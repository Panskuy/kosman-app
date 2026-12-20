import type { JenisIdentitas, JenisKelamin } from "@prisma/client";
import { z } from "zod";

import { buatAkunSchema } from "@/features/auth/schemas/pengguna-schema";

export const JENIS_IDENTITAS = ["KTP", "KTM"] as const satisfies readonly JenisIdentitas[];
export const JENIS_IDENTITAS_LABEL: Record<JenisIdentitas, string> = {
  KTP: "KTP",
  KTM: "KTM (Kartu Tanda Mahasiswa)",
};

export const JENIS_KELAMIN = ["LAKI_LAKI", "PEREMPUAN"] as const satisfies readonly JenisKelamin[];
export const JENIS_KELAMIN_LABEL: Record<JenisKelamin, string> = {
  LAKI_LAKI: "Laki-laki",
  PEREMPUAN: "Perempuan",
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
  jenisKelamin: z.enum(JENIS_KELAMIN, "Pilih jenis kelamin"),
  kontakDaruratNama: z
    .string()
    .trim()
    .min(1, "Nama kontak darurat wajib diisi")
    .max(100, "Maksimal 100 karakter"),
  kontakDaruratHp: noHp("Nomor HP kontak darurat wajib diisi"),
  kontakDaruratHubungan: z
    .string("Hubungan kontak darurat wajib diisi")
    .trim()
    .min(1, "Hubungan kontak darurat wajib diisi")
    .max(50, "Maksimal 50 karakter"),
  tanggalMasuk: tanggal,
});

/** "  budi   SANTOSO " dan "Budi Santoso" dianggap nama yang sama. */
const samakanNama = (v: string) => v.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Kontak darurat harus orang lain: nama dan nomor HP-nya masing-masing tidak boleh sama dengan
 * penghuni (CR-002). Nomor HP sudah dinormalisasi oleh schema. null jika tidak ada masalah.
 * Di luar schema karena saat mengubah data, nama penghuni diambil dari akunnya, bukan dari form.
 */
export function errorKontakDarurat(data: {
  nama: string;
  noHp: string;
  kontakDaruratNama: string;
  kontakDaruratHp: string;
}): Record<string, string[]> | null {
  const error: Record<string, string[]> = {};
  if (samakanNama(data.kontakDaruratNama) === samakanNama(data.nama)) {
    error.kontakDaruratNama = ["Isi nama orang lain, bukan penghuni sendiri"];
  }
  if (data.kontakDaruratHp === data.noHp) {
    error.kontakDaruratHp = ["Isi nomor HP orang lain, bukan nomor penghuni sendiri"];
  }
  return Object.keys(error).length > 0 ? error : null;
}

/**
 * Pasangan sekamar. Aturan kos: satu kamar boleh diisi 2 orang hanya jika suami-istri;
 * bukti nikah diperiksa langsung oleh pengelola, tidak diunggah. Yang disimpan: nama,
 * nomor HP, jenis kelamin, dan KTP pasangan (file, divalidasi terpisah di action). Semua wajib.
 */
export const pasanganSchema = z.discriminatedUnion("ada", [
  z.object({ ada: z.literal(false) }),
  z.object({
    ada: z.literal(true),
    pasanganNama: z.string().trim().min(1, "Nama pasangan wajib diisi").max(100, "Maksimal 100 karakter"),
    pasanganNoHp: noHp("Nomor HP pasangan wajib diisi"),
    pasanganJenisKelamin: z.enum(JENIS_KELAMIN, "Pilih jenis kelamin pasangan"),
  }),
]);

/**
 * Penghuni baru: akun login dibuat sekaligus dengan data huniannya (alur: deal lewat WhatsApp,
 * lalu pengelola mendaftarkan). Tidak ada akun penghuni tanpa data lengkap.
 */
export const tambahPenghuniSchema = dataPenghuniSchema.extend({
  name: buatAkunSchema.shape.name,
  email: buatAkunSchema.shape.email,
  password: buatAkunSchema.shape.password,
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
