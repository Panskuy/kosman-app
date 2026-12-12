import { z } from "zod";

import { rapikanNomorWa } from "@/lib/whatsapp";

/** Variabel lingkungan sisi server. Gagal saat start jika ada yang kosong/salah. */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "Minimal 32 karakter. Buat dengan: openssl rand -base64 32"),
  BETTER_AUTH_URL: z.url(),
  // Folder penyimpanan file upload (foto kamar, KTP, bukti bayar). Di luar folder public/.
  UPLOAD_DIR: z.string().min(1).default("./storage"),
  // Nomor WhatsApp pengelola untuk tombol pesan kamar, mis. "0812-3456-7890".
  // Kosong: tombol tidak tampil. Diisi tapi salah: aplikasi gagal start.
  // Kunci untuk endpoint /api/cron/* (dipanggil penjadwal tanpa login). Kosong: endpoint cron
  // menolak semua permintaan, jadi pengingat tagihan H-3 tidak berjalan.
  CRON_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || v.length >= 32, "Minimal 32 karakter. Buat dengan: openssl rand -base64 32"),
  /** Alamat kos untuk peta di landing page. Kosong: peta mencari berdasarkan nama kos. */
  ALAMAT_KOS: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || null),
  WA_PENGELOLA: z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const nomor = rapikanNomorWa(v);
      if (!nomor) ctx.addIssue({ code: "custom", message: "Bukan nomor WhatsApp yang sah, contoh: 081234567890" });
      return nomor;
    }),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Env tidak valid:", z.treeifyError(parsed.error));
  throw new Error("Env tidak valid. Cek file .env (contoh di .env.example).");
}

export const env = parsed.data;
