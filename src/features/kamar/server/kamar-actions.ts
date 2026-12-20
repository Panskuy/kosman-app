"use server";

import "server-only";

import { Prisma } from "@prisma/client";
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
  FOTO_KAMAR_MAKS,
  kamarIdSchema,
  kamarSchema,
  STATUS_KAMAR_LABEL,
  ubahStatusSchema,
} from "../schemas/kamar-schema";
import { slugKamar } from "../slug";

const FORMAT_FOTO = ["jpg", "png", "webp"] as const;

/** Daftar dan semua halaman detail kamar (admin & publik), serta dashboard. */
function segarkan() {
  revalidatePath("/admin/kamar", "layout");
  revalidatePath("/kamar", "layout");
  revalidatePath("/admin/dashboard");
}

const NOMOR_DIPAKAI = "Nomor kamar sudah dipakai kamar lain";
const NOMOR_MIRIP =
  "Nomor kamar terlalu mirip dengan kamar lain. Huruf besar/kecil, spasi, dan tanda baca tidak membedakan nomor";

/** Pesan untuk pelanggaran unik nomor/slug, atau null jika error lain. */
function pesanNomorBentrok(error: unknown): string | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return null;
  return String(error.meta?.target ?? "").includes("slug") ? NOMOR_MIRIP : NOMOR_DIPAKAI;
}

function gagalNomor(pesan: string): ActionResult {
  return { ok: false, error: pesan + ".", fieldErrors: { nomor: [pesan] } };
}

function bacaFormKamar(formData: FormData) {
  return kamarSchema.safeParse({
    nomor: formData.get("nomor"),
    tipe: formData.get("tipe"),
    harga: formData.get("harga"),
    panjangCm: formData.get("panjang") ?? "",
    lebarCm: formData.get("lebar") ?? "",
    fasilitas: formData.get("fasilitas") ?? "",
    deskripsi: formData.get("deskripsi") ?? "",
  });
}

const GAGAL_VALIDASI = "Periksa kembali isian form.";

// ---------------------------------------------------------------------------

export async function buatKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ kamar: ["create"] });

  const parsed = bacaFormKamar(formData);
  if (!parsed.success) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const slug = slugKamar(parsed.data.nomor);
  try {
    await prisma.kamar.create({ data: { ...parsed.data, slug }, select: { id: true } });
  } catch (error) {
    const bentrok = pesanNomorBentrok(error);
    if (bentrok) return gagalNomor(bentrok);
    log.error("buatKamar gagal", error);
    return { ok: false, error: "Gagal menyimpan kamar. Coba lagi." };
  }

  segarkan();
  // Lanjut ke halaman detail agar foto bisa langsung ditambahkan.
  redirect(`/admin/kamar/${slug}?baru=1`);
}

export async function ubahKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ kamar: ["update"] });

  const kamarId = kamarIdSchema.safeParse(formData.get("kamarId"));
  if (!kamarId.success) return { ok: false, error: "Permintaan tidak valid." };

  const parsed = bacaFormKamar(formData);
  if (!parsed.success) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const lama = await prisma.kamar.findUnique({ where: { id: kamarId.data }, select: { slug: true } });
  if (!lama) return { ok: false, error: "Kamar tidak ditemukan." };

  const slug = slugKamar(parsed.data.nomor);
  try {
    const hasil = await prisma.kamar.updateMany({ where: { id: kamarId.data }, data: { ...parsed.data, slug } });
    if (hasil.count === 0) return { ok: false, error: "Kamar tidak ditemukan." };
  } catch (error) {
    const bentrok = pesanNomorBentrok(error);
    if (bentrok) return gagalNomor(bentrok);
    log.error("ubahKamar gagal", error, { kamarId: kamarId.data });
    return { ok: false, error: "Gagal menyimpan perubahan. Coba lagi." };
  }

  segarkan();
  // Nomor berubah berarti alamat halaman ikut berubah; alamat lama sudah tidak ada.
  if (slug !== lama.slug) redirect(`/admin/kamar/${slug}?alamatBaru=1`);
  return { ok: true, data: undefined, message: "Perubahan disimpan." };
}

/** Dilempar dari dalam transaksi agar perubahan status dibatalkan. */
class KamarBerpenghuni extends Error {}

export async function ubahStatusKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ kamar: ["update-status"] });

  const parsed = ubahStatusSchema.safeParse({
    kamarId: formData.get("kamarId"),
    statusLama: formData.get("statusLama"),
    statusBaru: formData.get("statusBaru"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Pilih status baru.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { kamarId, statusLama, statusBaru } = parsed.data;
  if (statusLama === statusBaru) return { ok: false, error: "Status yang dipilih sama dengan status sekarang." };

  let diubah: boolean;
  try {
    diubah = await transaksi(async (tx) => {
      // TODO(WBS 1.4.1): tolak KOSONG jika masih ada booking DISETUJUI yang belum jadi penghuni.

      // Syarat statusLama mencegah dua orang mengubah status bersamaan tanpa saling tahu.
      const { count } = await tx.kamar.updateMany({
        where: { id: kamarId, status: statusLama },
        data: { status: statusBaru },
      });
      if (count !== 1) return false;

      // Kamar yang masih punya penghuni hanya boleh Terisi (CR-001); penghuni dikeluarkan lewat modul Penghuni.
      // Dicek setelah update: baris kamar sudah terkunci, jadi penghuni tidak bisa masuk di antara cek dan update.
      if (statusBaru !== "TERISI") {
        const penghuni = await tx.penghuni.findUnique({ where: { kamarId }, select: { id: true } });
        if (penghuni) throw new KamarBerpenghuni();
      }
      return true;
    });
  } catch (error) {
    if (!(error instanceof KamarBerpenghuni)) throw error;
    return {
      ok: false,
      error: "Kamar ini masih tercatat punya penghuni, jadi statusnya harus Terisi. Pemilik bisa mengeluarkan penghuninya di menu Penghuni.",
    };
  }
  if (!diubah) {
    return { ok: false, error: "Status kamar sudah diubah orang lain. Muat ulang halaman lalu coba lagi." };
  }

  segarkan();
  return { ok: true, data: undefined, message: `Status diubah menjadi ${STATUS_KAMAR_LABEL[statusBaru]}.` };
}

export async function hapusKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ kamar: ["delete"] });

  const kamarId = kamarIdSchema.safeParse(formData.get("kamarId"));
  if (!kamarId.success) return { ok: false, error: "Permintaan tidak valid." };

  const hasil = await transaksi(async (tx) => {
    const kamar = await tx.kamar.findUnique({
      where: { id: kamarId.data },
      select: {
        status: true,
        penghuni: { select: { id: true } },
        foto: { select: { path: true } },
        _count: { select: { booking: true, komplain: true } },
      },
    });
    if (!kamar) return { kode: "tidak-ada" as const };
    // Riwayat booking dan komplain ikut terhapus konteksnya jika kamar dihapus, jadi ditolak.
    if (kamar.status !== "KOSONG" || kamar.penghuni || kamar._count.booking > 0 || kamar._count.komplain > 0) {
      return { kode: "dipakai" as const };
    }
    await tx.kamar.delete({ where: { id: kamarId.data } }); // FotoKamar ikut terhapus (Cascade)
    return { kode: "ok" as const, foto: kamar.foto.map((f) => f.path) };
  });

  if (hasil.kode === "tidak-ada") return { ok: false, error: "Kamar tidak ditemukan." };
  if (hasil.kode === "dipakai") {
    return {
      ok: false,
      error: "Kamar tidak bisa dihapus karena sedang dipakai atau punya riwayat booking/komplain.",
    };
  }

  // File dihapus setelah data terhapus; jika gagal, hanya menyisakan file yatim, data tetap konsisten.
  const gagal = (await Promise.allSettled(hasil.foto.map((key) => hapusFile(key)))).filter((r) => r.status === "rejected");
  if (gagal.length) log.warn("sebagian file foto kamar tidak terhapus", { kamarId: kamarId.data, jumlah: gagal.length });

  segarkan();
  redirect("/admin/kamar");
}

// ---------------------------------------------------------------------------
// FOTO
// ---------------------------------------------------------------------------

export async function tambahFotoKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ kamar: ["update"] });
  if (!cobaAmbilJatah("upload", session.user.id)) return { ok: false, error: PESAN_TERLALU_SERING };

  const kamarId = kamarIdSchema.safeParse(formData.get("kamarId"));
  if (!kamarId.success) return { ok: false, error: "Permintaan tidak valid." };

  const kamar = await prisma.kamar.findUnique({
    where: { id: kamarId.data },
    select: { id: true, _count: { select: { foto: true } } },
  });
  if (!kamar) return { ok: false, error: "Kamar tidak ditemukan." };
  if (kamar._count.foto >= FOTO_KAMAR_MAKS) {
    return { ok: false, error: `Maksimal ${FOTO_KAMAR_MAKS} foto per kamar. Hapus foto lama dulu.` };
  }

  const upload = await validasiUpload(formData.get("foto"), FORMAT_FOTO);
  if (!upload.ok) return { ok: false, error: upload.error, fieldErrors: { foto: [upload.error] } };

  const key = await simpanFile({ bytes: upload.bytes, ext: upload.ext, visibilitas: "publik", folder: "kamar" });

  try {
    const terakhir = await prisma.fotoKamar.aggregate({ where: { kamarId: kamar.id }, _max: { urutan: true } });
    await prisma.fotoKamar.create({
      data: { kamarId: kamar.id, path: key, urutan: (terakhir._max.urutan ?? -1) + 1 },
    });
  } catch (error) {
    await hapusFile(key); // jangan tinggalkan file tanpa data
    log.error("tambahFotoKamar gagal", error, { kamarId: kamar.id });
    return { ok: false, error: "Gagal menyimpan foto. Coba lagi." };
  }

  segarkan();
  return { ok: true, data: undefined, message: "Foto ditambahkan." };
}

export async function hapusFotoKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ kamar: ["update"] });

  const kamarId = kamarIdSchema.safeParse(formData.get("kamarId"));
  const fotoId = kamarIdSchema.safeParse(formData.get("fotoId"));
  if (!kamarId.success || !fotoId.success) return { ok: false, error: "Permintaan tidak valid." };

  // kamarId ikut di filter: foto milik kamar lain tidak bisa dihapus lewat form kamar ini.
  const foto = await prisma.fotoKamar.findFirst({
    where: { id: fotoId.data, kamarId: kamarId.data },
    select: { id: true, path: true },
  });
  if (!foto) return { ok: false, error: "Foto tidak ditemukan." };

  await prisma.fotoKamar.delete({ where: { id: foto.id } });
  await hapusFile(foto.path).catch((error) => log.error("hapus file foto kamar gagal", error, { key: foto.path }));

  segarkan();
  return { ok: true, data: undefined, message: "Foto dihapus." };
}
