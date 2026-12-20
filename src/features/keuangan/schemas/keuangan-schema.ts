import type { JenisTransaksi } from "@prisma/client";
import { z } from "zod";

import type { NadaStatus } from "@/components/ui/Chip";

export const JENIS_TRANSAKSI_LABEL: Record<JenisTransaksi, string> = {
  PEMASUKAN: "Pemasukan",
  PENGELUARAN: "Pengeluaran",
};

export const NADA_JENIS: Record<JenisTransaksi, NadaStatus> = {
  PEMASUKAN: "ok",
  PENGELUARAN: "danger",
};

/**
 * Kategori yang hanya diisi sistem: Sewa dari pembayaran yang diverifikasi.
 * ASUMSI: tidak boleh dipilih untuk transaksi manual, agar laporan tidak menghitung uang yang sama dua kali.
 * Deposit dicatat manual: booking lewat WhatsApp, jadi tidak ada sumber otomatisnya.
 */
export const KODE_KATEGORI_SISTEM = ["SEWA"] as const;

export function kategoriSistem(kode: string | null): boolean {
  return kode !== null && (KODE_KATEGORI_SISTEM as readonly string[]).includes(kode);
}

export const NOMINAL_MAKS = 1_000_000_000; // jauh di bawah batas kolom Int (2,1 miliar)
export const KETERANGAN_MAKS = 200;

/** "Rp 1.500.000", "1500000", "1 500 000" -> 1500000. null jika bukan bilangan bulat rupiah. */
export function uraiNominal(nilai: unknown): number | null {
  if (typeof nilai !== "string") return null;
  const bersih = nilai.replace(/^\s*rp\.?/i, "").replace(/[\s.]/g, "");
  if (!/^\d{1,13}$/.test(bersih)) return null;
  const angka = Number(bersih);
  return Number.isSafeInteger(angka) ? angka : null;
}

export const idSchema = z.string().regex(/^[a-z0-9]{1,40}$/);

const tanggalSchema = z
  .string("Tanggal wajib diisi")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid")
  // tanggal yang tidak ada (mis. 2026-02-31) ditolak: hasil Date harus kembali ke teks yang sama
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "Tanggal tidak valid")
  .transform((s) => new Date(`${s}T00:00:00Z`))
  .refine((d) => d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100, "Tanggal tidak valid");

export const transaksiSchema = z.object({
  kategoriId: z.string("Pilih kategori").regex(/^[a-z0-9]{1,40}$/, "Pilih kategori"),
  nominal: z
    .unknown()
    .transform(uraiNominal)
    .pipe(
      z
        .number("Nominal harus berupa angka rupiah, mis. 150000")
        .min(1, "Nominal minimal Rp 1")
        .max(NOMINAL_MAKS, "Nominal terlalu besar"),
    ),
  tanggal: tanggalSchema,
  keterangan: z
    .string()
    .trim()
    .max(KETERANGAN_MAKS, `Keterangan maksimal ${KETERANGAN_MAKS} karakter`)
    .optional()
    .transform((v) => (v ? v : null)),
});

export type IsianTransaksi = z.infer<typeof transaksiSchema>;
