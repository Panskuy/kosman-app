"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hariIniWib, kunciPeriode } from "@/features/pembayaran/periode";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { log } from "@/server/log";
import type { ActionResult } from "@/types/action-result";

import { idSchema, kategoriSistem, transaksiSchema, type IsianTransaksi } from "../schemas/keuangan-schema";

const BUKAN_MANUAL = "Transaksi ini tidak ditemukan atau dicatat otomatis oleh sistem, jadi tidak bisa diubah di sini.";

/** Hanya transaksi yang dicatat manual yang boleh diubah atau dihapus. */
const MANUAL = { pembayaranId: null, bookingId: null } as const;

function segarkan() {
  revalidatePath("/admin/keuangan", "layout");
}

const periodeDari = (tanggal: Date) => kunciPeriode({ tahun: tanggal.getUTCFullYear(), bulan: tanggal.getUTCMonth() + 1 });

type HasilPeriksa = { ok: true; data: IsianTransaksi & { jenis: "PEMASUKAN" | "PENGELUARAN" } } | { ok: false; hasil: ActionResult };

/** Validasi isian + aturan yang butuh database. Jenis transaksi selalu mengikuti kategorinya. */
async function periksa(formData: FormData): Promise<HasilPeriksa> {
  const parsed = transaksiSchema.safeParse({
    kategoriId: formData.get("kategoriId"),
    nominal: formData.get("nominal"),
    tanggal: formData.get("tanggal"),
    keterangan: formData.get("keterangan") ?? undefined,
  });
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    return { ok: false, hasil: { ok: false, error: "Periksa kembali isian form.", fieldErrors } };
  }

  if (parsed.data.tanggal.getTime() > hariIniWib().getTime()) {
    const pesan = "Tanggal tidak boleh setelah hari ini.";
    return { ok: false, hasil: { ok: false, error: pesan, fieldErrors: { tanggal: [pesan] } } };
  }

  const kategori = await prisma.kategoriKeuangan.findUnique({
    where: { id: parsed.data.kategoriId },
    select: { jenis: true, kode: true, aktif: true },
  });
  if (!kategori || !kategori.aktif || kategoriSistem(kategori.kode)) {
    const pesan = "Kategori tidak tersedia. Pilih kategori lain.";
    return { ok: false, hasil: { ok: false, error: pesan, fieldErrors: { kategoriId: [pesan] } } };
  }

  return { ok: true, data: { ...parsed.data, jenis: kategori.jenis } };
}

export async function catatTransaksi(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ keuangan: ["create"] });
  const cek = await periksa(formData);
  if (!cek.ok) return cek.hasil;
  const { jenis, kategoriId, nominal, tanggal, keterangan } = cek.data;

  try {
    // Pencatat selalu dari sesi, tidak dari input.
    await prisma.transaksiKeuangan.create({
      data: { jenis, kategoriId, nominal, tanggal, keterangan, dicatatOlehId: session.user.id },
      select: { id: true },
    });
  } catch (error) {
    log.error("gagal mencatat transaksi keuangan", error);
    return { ok: false, error: "Gagal menyimpan. Coba lagi." };
  }

  segarkan();
  redirect(`/admin/keuangan?periode=${periodeDari(tanggal)}&disimpan=1`);
}

export async function ubahTransaksi(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ keuangan: ["update"] });
  const id = idSchema.safeParse(formData.get("transaksiId"));
  if (!id.success) return { ok: false, error: BUKAN_MANUAL };

  const cek = await periksa(formData);
  if (!cek.ok) return cek.hasil;
  const { jenis, kategoriId, nominal, tanggal, keterangan } = cek.data;

  let jumlah: number;
  try {
    // Syarat MANUAL ada di where: transaksi otomatis tidak pernah tersentuh, walau id-nya dikirim.
    ({ count: jumlah } = await prisma.transaksiKeuangan.updateMany({
      where: { id: id.data, ...MANUAL },
      data: { jenis, kategoriId, nominal, tanggal, keterangan },
    }));
  } catch (error) {
    log.error("gagal mengubah transaksi keuangan", error);
    return { ok: false, error: "Gagal menyimpan. Coba lagi." };
  }
  if (jumlah !== 1) return { ok: false, error: BUKAN_MANUAL };

  segarkan();
  redirect(`/admin/keuangan?periode=${periodeDari(tanggal)}&disimpan=1`);
}

export async function hapusTransaksi(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ keuangan: ["delete"] });
  const id = idSchema.safeParse(formData.get("transaksiId"));
  if (!id.success) return { ok: false, error: BUKAN_MANUAL };

  let jumlah: number;
  try {
    ({ count: jumlah } = await prisma.transaksiKeuangan.deleteMany({ where: { id: id.data, ...MANUAL } }));
  } catch (error) {
    log.error("gagal menghapus transaksi keuangan", error);
    return { ok: false, error: "Gagal menghapus. Coba lagi." };
  }
  if (jumlah !== 1) return { ok: false, error: BUKAN_MANUAL };

  log.info("transaksi keuangan dihapus", { transaksiId: id.data, oleh: session.user.id });
  segarkan();
  return { ok: true, data: undefined, message: "Transaksi dihapus." };
}
