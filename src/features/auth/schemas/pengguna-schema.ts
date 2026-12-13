import { z } from "zod";

/** Role yang boleh dibuat dari aplikasi. Pemilik hanya satu (charter Tabel 2) dan dibuat oleh seed. */
export const ROLE_DAPAT_DIBUAT = ["penjaga", "penghuni"] as const;
export type RoleDapatDibuat = (typeof ROLE_DAPAT_DIBUAT)[number];

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const password = z
  .string()
  .min(PASSWORD_MIN, `Password minimal ${PASSWORD_MIN} karakter`)
  .max(PASSWORD_MAX, `Password maksimal ${PASSWORD_MAX} karakter`);

export const buatAkunSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter"),
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .max(254, "Email terlalu panjang")
    .toLowerCase()
    .pipe(z.email("Format email tidak valid")),
  role: z.enum(ROLE_DAPAT_DIBUAT, "Pilih jenis akun"),
  password,
});

export const userIdSchema = z.string().trim().min(1).max(64);

export const resetPasswordSchema = z.object({
  userId: userIdSchema,
  password,
});

/** Ganti password sendiri. Dicek ulang di server oleh Better Auth (password lama, panjang). */
export const gantiPasswordSchema = z
  .object({
    passwordLama: z.string().min(1, "Password lama wajib diisi").max(PASSWORD_MAX),
    passwordBaru: password,
    konfirmasi: z.string(),
  })
  .refine((v) => v.passwordBaru === v.konfirmasi, { path: ["konfirmasi"], message: "Konfirmasi tidak sama dengan password baru" })
  .refine((v) => v.passwordBaru !== v.passwordLama, { path: ["passwordBaru"], message: "Password baru harus berbeda dari yang lama" });

export type BuatAkunInput = z.infer<typeof buatAkunSchema>;

/** Ubah nama dan email akun mana pun (hanya Pemilik). */
export const ubahAkunSchema = z.object({
  userId: userIdSchema,
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter"),
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .max(254, "Email terlalu panjang")
    .toLowerCase()
    .pipe(z.email("Format email tidak valid")),
});
