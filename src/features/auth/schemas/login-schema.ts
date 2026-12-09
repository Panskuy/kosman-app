import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .max(254, "Email terlalu panjang")
    .toLowerCase()
    .pipe(z.email("Format email tidak valid")),
  // Password tidak di-trim: spasi bisa jadi bagian dari password.
  password: z.string().min(1, "Password wajib diisi").max(128, "Password terlalu panjang"),
});

export type LoginInput = z.infer<typeof loginSchema>;
