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
export const DESKRIPSI_MAKS = 1000;
/** Batas sisi kamar dalam meter. Di luar ini hampir pasti salah ketik (mis. sentimeter ditulis sebagai meter). */
export const UKURAN_MIN_M = 1;
export const UKURAN_MAKS_M = 20;

/**
 * "3", "3,5", "3.5", "3,5 m" -> 350 (sentimeter). Kosong -> null. Selain bentuk itu -> NaN agar ditolak.
 * Dipakai juga di form untuk pratinjau luas.
 */
export function uraiMeter(v: string): number | null {
  const bersih = v.trim().replace(/\s*m$/i, "").replace(",", ".");
  if (bersih === "") return null;
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(bersih)) return Number.NaN;
  return Math.round(Number(bersih) * 100);
}

/** 350 -> "3,5" */
export function cmKeMeter(cm: number): string {
  return (cm / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

/** 300 × 350 cm -> "10,5 m²" */
export function formatLuas(panjangCm: number, lebarCm: number): string {
  return `${((panjangCm * lebarCm) / 10_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} m²`;
}

/** "3 × 3,5 m (10,5 m²)", atau null jika ukuran belum diisi. */
export function formatUkuran(kamar: { panjangCm: number | null; lebarCm: number | null }): string | null {
  const { panjangCm: p, lebarCm: l } = kamar;
  if (!p || !l) return null;
  return `${cmKeMeter(p)} × ${cmKeMeter(l)} m (${formatLuas(p, l)})`;
}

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

/** Sisi kamar dalam meter -> sentimeter, atau null jika dikosongkan. */
const sisi = (nama: string) =>
  z.preprocess(
    (v) => (v === undefined || v === null ? null : typeof v === "string" ? uraiMeter(v) : v),
    z
      .number(`${nama} harus berupa angka meter, mis. 3 atau 3,5`)
      .int()
      .min(UKURAN_MIN_M * 100, `${nama} minimal ${UKURAN_MIN_M} meter`)
      .max(UKURAN_MAKS_M * 100, `${nama} maksimal ${UKURAN_MAKS_M} meter`)
      .nullable(),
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
  panjangCm: sisi("Panjang"),
  lebarCm: sisi("Lebar"),
  fasilitas,
  deskripsi: z
    .string()
    .trim()
    .max(DESKRIPSI_MAKS, `Deskripsi maksimal ${DESKRIPSI_MAKS} karakter`)
    .transform((v) => v || null),
})
  // Ukuran diisi lengkap (panjang dan lebar) atau dikosongkan keduanya.
  .superRefine((v, ctx) => {
    if (v.panjangCm === null && v.lebarCm !== null) {
      ctx.addIssue({ code: "custom", path: ["panjangCm"], message: "Isi panjang kamar juga, atau kosongkan keduanya" });
    }
    if (v.lebarCm === null && v.panjangCm !== null) {
      ctx.addIssue({ code: "custom", path: ["lebarCm"], message: "Isi lebar kamar juga, atau kosongkan keduanya" });
    }
  });

export const kamarIdSchema = z.string().trim().min(1).max(40);

export const ubahStatusSchema = z.object({
  kamarId: kamarIdSchema,
  statusLama: z.enum(STATUS_KAMAR),
  statusBaru: z.enum(STATUS_KAMAR, "Pilih status baru"),
});

export type KamarInput = z.infer<typeof kamarSchema>;
