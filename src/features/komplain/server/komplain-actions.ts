"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { transaksi } from "@/server/db/transaksi";
import { log } from "@/server/log";
import { cobaAmbilJatah, PESAN_TERLALU_SERING } from "@/server/rate-limit";
import { hapusFile, simpanFile, validasiUpload } from "@/server/storage";
import type { ActionResult } from "@/types/action-result";

import {
  buatKomplainSchema,
  FORMAT_FOTO_KOMPLAIN,
  FOTO_KOMPLAIN_MAKS,
  STATUS_KOMPLAIN_LABEL,
  ubahStatusKomplainSchema,
} from "../schemas/komplain-schema";

/** Error yang sengaja dilempar dari dalam transaksi agar transaksi dibatalkan. */
class Gagal extends Error {}

function segarkan() {
  revalidatePath("/admin/komplain", "layout");
  revalidatePath("/admin/dashboard");
  revalidatePath("/penghuni", "layout");
}

async function hapusSemua(keys: string[]) {
  const hasil = await Promise.allSettled(keys.map((k) => hapusFile(k)));
  const gagal = hasil.filter((r) => r.status === "rejected").length;
  if (gagal) log.warn("sebagian foto komplain tidak terhapus", { jumlah: gagal });
}

// ---------------------------------------------------------------------------
// Penghuni: buat komplain
// ---------------------------------------------------------------------------

export async function buatKomplain(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ komplain: ["create"] });
  if (!cobaAmbilJatah("komplain", session.user.id)) return { ok: false, error: PESAN_TERLALU_SERING };

  const parsed = buatKomplainSchema.safeParse({
    jenis: formData.get("jenis"),
    judul: formData.get("judul"),
    deskripsi: formData.get("deskripsi"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali isian form.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { jenis, judul, deskripsi } = parsed.data;

  // Kamar diambil dari data hunian pelapor, tidak dari input: penghuni tidak bisa melapor atas nama kamar lain.
  const penghuni = await prisma.penghuni.findUnique({
    where: { userId: session.user.id },
    select: { kamarId: true, tanggalKeluar: true },
  });
  if (!penghuni || penghuni.tanggalKeluar) {
    return { ok: false, error: "Akun kamu belum tercatat sebagai penghuni aktif. Hubungi pemilik kos." };
  }
  if (jenis === "KAMAR" && !penghuni.kamarId) {
    const pesan = "Kamu belum tercatat menempati kamar. Pilih Area bersama, atau hubungi pemilik kos.";
    return { ok: false, error: pesan, fieldErrors: { jenis: [pesan] } };
  }

  // Input file kosong dikirim browser sebagai File berukuran 0: tidak dihitung.
  const fileFoto = formData.getAll("foto").filter((f) => !(f instanceof File) || f.size > 0);
  if (fileFoto.length > FOTO_KOMPLAIN_MAKS) {
    const pesan = `Maksimal ${FOTO_KOMPLAIN_MAKS} foto.`;
    return { ok: false, error: pesan, fieldErrors: { foto: [pesan] } };
  }
  // Semua foto divalidasi dulu, baru disimpan: satu foto salah tidak meninggalkan foto lain di disk.
  const fotoValid = [];
  for (const file of fileFoto) {
    const hasil = await validasiUpload(file, FORMAT_FOTO_KOMPLAIN);
    if (!hasil.ok) return { ok: false, error: hasil.error, fieldErrors: { foto: [hasil.error] } };
    fotoValid.push(hasil);
  }

  const keys: string[] = [];
  let id: string;
  try {
    for (const f of fotoValid) {
      keys.push(await simpanFile({ bytes: f.bytes, ext: f.ext, visibilitas: "privat", folder: "komplain" }));
    }
    const komplain = await transaksi((tx) =>
      tx.komplain.create({
        data: {
          jenis,
          judul,
          deskripsi,
          kamarId: jenis === "KAMAR" ? penghuni.kamarId : null,
          pelaporId: session.user.id,
          foto: { create: keys.map((path) => ({ path })) },
          riwayat: { create: { status: "DITERIMA", olehId: session.user.id } },
        },
        select: { id: true },
      }),
    );
    id = komplain.id;
  } catch (error) {
    await hapusSemua(keys);
    log.error("buatKomplain gagal", error);
    return { ok: false, error: "Gagal mengirim komplain. Coba lagi." };
  }

  segarkan();
  redirect(`/penghuni/komplain/${id}?baru=1`);
}

// ---------------------------------------------------------------------------
// Pemilik & Penjaga: ubah status penanganan
// ---------------------------------------------------------------------------

export async function ubahStatusKomplain(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ komplain: ["update-status"] });

  const parsed = ubahStatusKomplainSchema.safeParse({
    komplainId: formData.get("komplainId"),
    statusLama: formData.get("statusLama"),
    statusBaru: formData.get("statusBaru"),
    catatan: formData.get("catatan") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    return { ok: false, error: fieldErrors.statusBaru?.[0] ?? "Periksa kembali isian form.", fieldErrors };
  }
  const { komplainId, statusLama, statusBaru, catatan } = parsed.data;

  try {
    await transaksi(async (tx) => {
      // Syarat status lama: dua petugas yang mengubah bersamaan tidak saling menimpa tanpa tahu.
      const { count } = await tx.komplain.updateMany({
        where: { id: komplainId, status: statusLama },
        data: { status: statusBaru, selesaiPada: statusBaru === "SELESAI" ? new Date() : null },
      });
      if (count !== 1) throw new Gagal("Status komplain sudah diubah orang lain. Muat ulang halaman lalu coba lagi.");
      await tx.riwayatKomplain.create({
        data: { komplainId, status: statusBaru, catatan, olehId: session.user.id },
        select: { id: true },
      });
    });
  } catch (error) {
    if (error instanceof Gagal) return { ok: false, error: error.message };
    log.error("ubahStatusKomplain gagal", error, { komplainId });
    return { ok: false, error: "Gagal menyimpan. Coba lagi." };
  }

  segarkan();
  return { ok: true, data: undefined, message: `Status diubah menjadi ${STATUS_KOMPLAIN_LABEL[statusBaru]}.` };
}
