import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";

import { env } from "@/config/env";
import { ac, roles } from "@/config/permissions";
import { prisma } from "@/server/db/prisma";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    // Tidak ada pendaftaran publik: akun Penjaga & Penghuni dibuat Pemilik
    // lewat auth.api.createUser (plugin admin). Akun Pemilik pertama dibuat oleh seed.
    disableSignUp: true,
    minPasswordLength: 8,
  },

  // Rate limit hanya berlaku untuk request HTTP ke /api/auth/*, bukan untuk
  // pemanggilan auth.api.* dari server. Karena itu login WAJIB lewat authClient.
  // Aktif otomatis di production; storage memori cukup untuk satu server.
  rateLimit: {
    customRules: {
      "/sign-in/email": { window: 60, max: 5 }, // 5 percobaan per menit per IP
      "/change-password": { window: 60, max: 5 }, // juga memeriksa password lama
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 hari
    updateAge: 60 * 60 * 24, // perpanjang sesi tiap 1 hari aktif
  },

  plugins: [
    admin({
      ac,
      roles,
      defaultRole: "penghuni",
      adminRoles: ["pemilik"],
    }),
    nextCookies(), // wajib paling akhir: agar Server Action bisa set cookie sesi
  ],
});

export type Session = typeof auth.$Infer.Session;
export type AuthUser = Session["user"];
