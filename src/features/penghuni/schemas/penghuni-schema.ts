import type { JenisIdentitas } from "@prisma/client";
import { z } from "zod";

export const JENIS_IDENTITAS = ["KTP", "KTM"] as const satisfies readonly JenisIdentitas[];
export const JENIS_IDENTITAS_LABEL: Record<JenisIdentitas, string> = {
  KTP: "KTP",
  KTM: "KTM (Kartu Tanda Mahasiswa)",
};

/** Format file foto identitas. PDF diterima untuk hasil scan. */
export const FORMAT_IDENTITAS = ["jpg", "png", "webp", "pdf"] as const;

/**
 * ASUMSI (TASKS.md §9 Q6, belum dikonfirmasi pemilik):
 * jatuh tempo bulanan = tanggal masuk. Masuk tanggal 29–31 dibulatkan ke 28
 * agar tanggalnya ada di setiap bulan, termasuk Februari.
 */
export function hariJatuhTempoDari(tanggalMasuk: Date): number {
  return Math.min(tanggalMasuk.getUTCDate(), 28);
}

/** "0812-3456 789" / "+62 812..." / "62812..." -> "0812..." */
export function normalisasiNoHp(v: string): string {
  const angka = v.replace(/[\s.()-]/g, "");
  if (angka.startsWith("+62")) return "0" + angka.slice(3);
  if (angka.startsWith("62")) return "0" + angka.slice(2);
  return angka;
}

const noHp = (pesanWajib: string) =>
  z
    .string()
    .trim()
    .min(1, pesanWajib)
    .transform(normalisasiNoHp)
    .pipe(z.string().regex(/^08\d{7,12}$/, "Nomor HP tidak valid, contoh 081234567890"));

/** Tanggal dari <input type="date"> (YYYY-MM-DD), disimpan sebagai tanggal UTC tanpa jam. */
const tanggal = z
  .string("Tanggal wajib diisi")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi")
  // tolak tanggal yang "meluber", mis. 2026-02-30 yang oleh Date dijadikan 2 Maret
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
  }, "Tanggal tidak valid")
  .transform((v) => new Date(`${v}T00:00:00Z`))
  .refine((d) => d.getUTCFullYear() >= 2000, "Tanggal tidak valid")
  .refine((d) => d.getTime() <= Date.now() + 366 * 24 * 60 * 60 * 1000, "Tanggal terlalu jauh ke depan");

const idSchema = z.string().trim().min(1).max(40);
export const penghuniIdSchema = idSchema;

/** Data yang bisa diubah setelah penghuni terdaftar. */
export const dataPenghuniSchema = z.object({
  noHp: noHp("Nomor HP wajib diisi"),
  jenisIdentitas: z.enum(JENIS_IDENTITAS, "Pilih jenis identitas"),
  kontakDaruratNama: z
    .string()
    .trim()
    .min(1, "Nama kontak darurat wajib diisi")
    .max(100, "Maksimal 100 karakter"),
  kontakDaruratHp: noHp("Nomor HP kontak darurat wajib diisi"),
  kontakDaruratHubungan: z
    .string()
    .trim()
    .max(50, "Maksimal 50 karakter")
    .transform((v) => v || null),
  tanggalMasuk: tanggal,
});

export const tambahPenghuniSchema = dataPenghuniSchema.extend({
  userId: z.string("Pilih akun penghuni").trim().min(1, "Pilih akun penghuni").max(40),
  kamarId: z.string("Pilih kamar").trim().min(1, "Pilih kamar").max(40),
});

export const pindahKamarSchema = z.object({
  penghuniId: idSchema,
  kamarIdBaru: z.string("Pilih kamar baru").trim().min(1, "Pilih kamar baru").max(40),
});

export const keluarkanSchema = z.object({
  penghuniId: idSchema,
  tanggalKeluar: tanggal,
});
