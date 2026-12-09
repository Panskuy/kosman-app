import type { StatusKamar, TipeKamar } from "@prisma/client";
import { z } from "zod";

import { slugKamar } from "../slug";

export const TIPE_KAMAR = ["AC", "NON_AC"] as const satisfies readonly TipeKamar[];
export const STATUS_KAMAR = ["KOSONG", "TERBOOKING", "TERISI"] as const satisfies readonly StatusKamar[];

export const TIPE_KAMAR_LABEL: Record<TipeKamar, string> = { AC: "AC", NON_AC: "Non-AC" };
export const STATUS_KAMAR_LABEL: Record<StatusKamar, string> = {
  KOSONG: "Kosong",
  TERBOOKING: "Terbooking",
  TERISI: "Terisi",
};

export const HARGA_MAKS = 100_000_000;
export const FASILITAS_MAKS = 20;
export const FOTO_KAMAR_MAKS = 8;

/** Buang "Rp", titik ribuan, dan spasi. Tanda minus/huruf tetap ada agar ditolak. */
export function bersihkanHarga(v: string): string {
  return v.replace(/rp/gi, "").replace(/[.\s]/g, "");
}

/** "1.500.000" / "Rp 1.500.000" / 1500000 -> 1500000 */
const harga = z.preprocess(
  (v) => (typeof v === "string" ? bersihkanHarga(v) : v),
  z.coerce
    .number("Harga harus berupa angka")
    .int()
    .min(1, "Harga wajib diisi")
    .max(HARGA_MAKS, "Harga terlalu besar"),
);

/** Satu fasilitas per baris -> array tanpa baris kosong dan tanpa duplikat. */
const fasilitas = z.preprocess(
  (v) =>
    typeof v === "string"
      ? [...new Set(v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))]
      : v,
  z
    .array(z.string().max(60, "Satu fasilitas maksimal 60 karakter"))
    .max(FASILITAS_MAKS, `Maksimal ${FASILITAS_MAKS} fasilitas`),
);

export const kamarSchema = z.object({
  nomor: z
    .string()
    .trim()
    .min(1, "Nomor kamar wajib diisi")
    .max(20, "Nomor kamar maksimal 20 karakter")
    .regex(/^[\p{L}\p{N} .-]+$/u, "Hanya huruf, angka, spasi, titik, dan tanda hubung")
    // Nomor dipakai sebagai alamat halaman kamar, jadi minimal satu huruf A-Z atau angka.
    .refine((v) => slugKamar(v) !== "", "Nomor kamar harus memuat huruf A-Z atau angka"),
  tipe: z.enum(TIPE_KAMAR, "Pilih tipe kamar"),
  harga,
  fasilitas,
  deskripsi: z
    .string()
    .trim()
    .max(1000, "Deskripsi maksimal 1000 karakter")
    .transform((v) => v || null),
});

export const kamarIdSchema = z.string().trim().min(1).max(40);

export const ubahStatusSchema = z.object({
  kamarId: kamarIdSchema,
  statusLama: z.enum(STATUS_KAMAR),
  statusBaru: z.enum(STATUS_KAMAR, "Pilih status baru"),
});

export type KamarInput = z.infer<typeof kamarSchema>;
