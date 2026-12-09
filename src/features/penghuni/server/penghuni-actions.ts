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
  dataPenghuniSchema,
  FORMAT_IDENTITAS,
  hariJatuhTempoDari,
  keluarkanSchema,
  penghuniIdSchema,
  pindahKamarSchema,
  tambahPenghuniSchema,
} from "../schemas/penghuni-schema";

const GAGAL_VALIDASI = "Periksa kembali isian form.";
const KAMAR_TIDAK_TERSEDIA = "Kamar sudah ditempati atau tidak tersedia. Pilih kamar lain.";

/** Error yang sengaja dilempar dari dalam transaksi agar transaksi dibatalkan. */
class Gagal extends Error {}

function segarkan(penghuniId?: string) {
  revalidatePath("/admin/penghuni");
  if (penghuniId) revalidatePath(`/admin/penghuni/${penghuniId}`);
  // status kamar ikut berubah
  revalidatePath("/admin/kamar", "layout");
  revalidatePath("/kamar", "layout");
  revalidatePath("/admin/dashboard");
}

function bacaDataPenghuni(formData: FormData) {
  return {
    noHp: formData.get("noHp"),
    jenisIdentitas: formData.get("jenisIdentitas"),
    kontakDaruratNama: formData.get("kontakDaruratNama"),
    kontakDaruratHp: formData.get("kontakDaruratHp"),
    kontakDaruratHubungan: formData.get("kontakDaruratHubungan") ?? "",
    tanggalMasuk: formData.get("tanggalMasuk"),
  };
}

/** File dianggap tidak diisi jika input file dikosongkan. */
function adaFile(v: FormDataEntryValue | null) {
  return v instanceof File && v.size > 0;
}

/**
 * Tandai kamar sebagai TERISI, hanya jika kamar masih bisa ditempati.
 * ASUMSI (TASKS.md §9 Q3): status kamar otomatis TERISI saat penghuni dimasukkan.
 */
async function tempatiKamar(tx: Prisma.TransactionClient, kamarId: string) {
  const { count } = await tx.kamar.updateMany({
    where: { id: kamarId, status: { in: ["KOSONG", "TERBOOKING"] }, penghuni: { is: null } },
    data: { status: "TERISI" },
  });
  if (count !== 1) throw new Gagal(KAMAR_TIDAK_TERSEDIA);
}

/** ASUMSI (TASKS.md §9 Q3): kamar otomatis KOSONG saat penghuninya keluar/pindah. */
async function kosongkanKamar(tx: Prisma.TransactionClient, kamarId: string) {
  await tx.kamar.update({ where: { id: kamarId }, data: { status: "KOSONG" } });
}

function pesanError(error: unknown, konteks: string): string {
  if (error instanceof Gagal) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    // unique kamarId / userId: didahului proses lain di saat bersamaan
    return "Data sudah diubah orang lain. Muat ulang halaman lalu coba lagi.";
  }
  log.error(konteks, error);
  return "Gagal menyimpan. Coba lagi.";
}

// ---------------------------------------------------------------------------

export async function tambahPenghuni(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ penghuni: ["create"] });
  if (!cobaAmbilJatah("upload", session.user.id)) return { ok: false, error: PESAN_TERLALU_SERING };

  const parsed = tambahPenghuniSchema.safeParse({
    ...bacaDataPenghuni(formData),
    userId: formData.get("userId"),
    kamarId: formData.get("kamarId"),
  });
  const upload = await validasiUpload(formData.get("fotoIdentitas"), FORMAT_IDENTITAS);

  if (!parsed.success || !upload.ok) {
    const fieldErrors = parsed.success ? {} : z.flattenError(parsed.error).fieldErrors;
    return {
      ok: false,
      error: GAGAL_VALIDASI,
      fieldErrors: { ...fieldErrors, ...(upload.ok ? {} : { fotoIdentitas: [upload.error] }) },
    };
  }
  const { userId, kamarId, tanggalMasuk, ...data } = parsed.data;

  // userId datang dari form: pastikan benar akun penghuni yang aktif dan belum punya data.
  const akun = await prisma.user.findFirst({
    where: { id: userId, role: "penghuni", penghuni: null, NOT: { banned: true } },
    select: { id: true },
  });
  if (!akun) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: { userId: ["Akun tidak tersedia, pilih akun lain"] } };
  }

  const key = await simpanFile({ bytes: upload.bytes, ext: upload.ext, visibilitas: "privat", folder: "identitas" });

  let id: string;
  try {
    id = await transaksi(async (tx) => {
      await tempatiKamar(tx, kamarId);
      const penghuni = await tx.penghuni.create({
        data: {
          ...data,
          tanggalMasuk,
          hariJatuhTempo: hariJatuhTempoDari(tanggalMasuk),
          fotoIdentitasPath: key,
          userId: akun.id,
          kamarId,
        },
        select: { id: true },
      });
      return penghuni.id;
    });
  } catch (error) {
    await hapusFile(key); // file KTP tidak boleh tertinggal tanpa data
    const pesan = pesanError(error, "tambahPenghuni gagal");
    return error instanceof Gagal
      ? { ok: false, error: pesan, fieldErrors: { kamarId: [pesan] } }
      : { ok: false, error: pesan };
  }

  segarkan(id);
  redirect(`/admin/penghuni/${id}`);
}

export async function ubahPenghuni(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ penghuni: ["update"] });

  const penghuniId = penghuniIdSchema.safeParse(formData.get("penghuniId"));
  if (!penghuniId.success) return { ok: false, error: "Permintaan tidak valid." };

  const parsed = dataPenghuniSchema.safeParse(bacaDataPenghuni(formData));
  // Foto identitas opsional saat mengubah: kosong = pakai foto lama.
  const fileBaru = formData.get("fotoIdentitas");
  if (adaFile(fileBaru) && !cobaAmbilJatah("upload", session.user.id)) {
    return { ok: false, error: PESAN_TERLALU_SERING };
  }
  const upload = adaFile(fileBaru) ? await validasiUpload(fileBaru, FORMAT_IDENTITAS) : null;

  if (!parsed.success || (upload && !upload.ok)) {
    const fieldErrors = parsed.success ? {} : z.flattenError(parsed.error).fieldErrors;
    return {
      ok: false,
      error: GAGAL_VALIDASI,
      fieldErrors: { ...fieldErrors, ...(upload && !upload.ok ? { fotoIdentitas: [upload.error] } : {}) },
    };
  }

  const lama = await prisma.penghuni.findUnique({
    where: { id: penghuniId.data },
    select: { id: true, fotoIdentitasPath: true, tanggalKeluar: true },
  });
  if (!lama) return { ok: false, error: "Data penghuni tidak ditemukan." };

  const { tanggalMasuk, ...data } = parsed.data;
  if (lama.tanggalKeluar && tanggalMasuk > lama.tanggalKeluar) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: { tanggalMasuk: ["Tanggal masuk setelah tanggal keluar"] } };
  }

  const keyBaru = upload?.ok
    ? await simpanFile({ bytes: upload.bytes, ext: upload.ext, visibilitas: "privat", folder: "identitas" })
    : null;

  try {
    await prisma.penghuni.update({
      where: { id: lama.id },
      data: {
        ...data,
        tanggalMasuk,
        hariJatuhTempo: hariJatuhTempoDari(tanggalMasuk),
        ...(keyBaru ? { fotoIdentitasPath: keyBaru } : {}),
      },
    });
  } catch (error) {
    if (keyBaru) await hapusFile(keyBaru);
    return { ok: false, error: pesanError(error, "ubahPenghuni gagal") };
  }

  // Foto lama dihapus hanya setelah data menunjuk ke foto baru.
  if (keyBaru) await hapusFile(lama.fotoIdentitasPath).catch((e) => log.error("hapus identitas lama gagal", e, { penghuniId: lama.id }));

  segarkan(lama.id);
  redirect(`/admin/penghuni/${lama.id}?disimpan=1`);
}

export async function pindahKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ penghuni: ["update"] });

  const parsed = pindahKamarSchema.safeParse({
    penghuniId: formData.get("penghuniId"),
    kamarIdBaru: formData.get("kamarIdBaru"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Pilih kamar baru.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { penghuniId, kamarIdBaru } = parsed.data;

  try {
    await transaksi(async (tx) => {
      const penghuni = await tx.penghuni.findUnique({
        where: { id: penghuniId },
        select: { kamarId: true, tanggalKeluar: true },
      });
      if (!penghuni || penghuni.tanggalKeluar || !penghuni.kamarId) throw new Gagal("Penghuni sudah tidak aktif.");
      if (penghuni.kamarId === kamarIdBaru) throw new Gagal("Itu kamar yang sekarang ditempati.");

      await tempatiKamar(tx, kamarIdBaru);
      await tx.penghuni.update({ where: { id: penghuniId }, data: { kamarId: kamarIdBaru } });
      await kosongkanKamar(tx, penghuni.kamarId);
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "pindahKamar gagal") };
  }

  segarkan(penghuniId);
  return { ok: true, data: undefined, message: "Penghuni sudah dipindahkan." };
}

export async function keluarkanPenghuni(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ penghuni: ["update"] });

  const parsed = keluarkanSchema.safeParse({
    penghuniId: formData.get("penghuniId"),
    tanggalKeluar: formData.get("tanggalKeluar"),
  });
  if (!parsed.success) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { penghuniId, tanggalKeluar } = parsed.data;

  try {
    await transaksi(async (tx) => {
      const penghuni = await tx.penghuni.findUnique({
        where: { id: penghuniId },
        select: { kamarId: true, tanggalMasuk: true, tanggalKeluar: true },
      });
      if (!penghuni || penghuni.tanggalKeluar) throw new Gagal("Penghuni sudah tercatat keluar.");
      if (tanggalKeluar < penghuni.tanggalMasuk) throw new Gagal("Tanggal keluar sebelum tanggal masuk.");

      await tx.penghuni.update({ where: { id: penghuniId }, data: { tanggalKeluar, kamarId: null } });
      if (penghuni.kamarId) await kosongkanKamar(tx, penghuni.kamarId);
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "keluarkanPenghuni gagal") };
  }

  segarkan(penghuniId);
  return { ok: true, data: undefined, message: "Penghuni tercatat keluar dan kamarnya kini Kosong." };
}

export async function hapusPenghuni(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ penghuni: ["delete"] });

  const penghuniId = penghuniIdSchema.safeParse(formData.get("penghuniId"));
  if (!penghuniId.success) return { ok: false, error: "Permintaan tidak valid." };

  let fotoIdentitasPath: string;
  try {
    fotoIdentitasPath = await transaksi(async (tx) => {
      const penghuni = await tx.penghuni.findUnique({
        where: { id: penghuniId.data },
        select: { kamarId: true, fotoIdentitasPath: true, _count: { select: { tagihan: true } } },
      });
      if (!penghuni) throw new Gagal("Data penghuni tidak ditemukan.");
      // Tagihan adalah catatan keuangan; jangan sampai hilang konteksnya.
      if (penghuni._count.tagihan > 0) {
        throw new Gagal("Penghuni ini sudah punya tagihan, jadi tidak bisa dihapus. Gunakan Keluarkan penghuni.");
      }
      await tx.penghuni.delete({ where: { id: penghuniId.data } });
      if (penghuni.kamarId) await kosongkanKamar(tx, penghuni.kamarId);
      return penghuni.fotoIdentitasPath;
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "hapusPenghuni gagal") };
  }

  // Data pribadi: file KTP ikut dihapus setelah datanya terhapus.
  await hapusFile(fotoIdentitasPath).catch((e) => log.error("hapus file identitas gagal", e, { penghuniId: penghuniId.data }));

  segarkan();
  redirect("/admin/penghuni");
}
