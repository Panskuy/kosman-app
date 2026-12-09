import { z } from "zod";

/** Variabel lingkungan sisi server. Gagal saat start jika ada yang kosong/salah. */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "Minimal 32 karakter. Buat dengan: openssl rand -base64 32"),
  BETTER_AUTH_URL: z.url(),
  // Folder penyimpanan file upload (foto kamar, KTP, bukti bayar). Di luar folder public/.
  UPLOAD_DIR: z.string().min(1).default("./storage"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Env tidak valid:", z.treeifyError(parsed.error));
  throw new Error("Env tidak valid. Cek file .env (contoh di .env.example).");
}

export const env = parsed.data;
