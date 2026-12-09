import "server-only";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

// Akun kos jumlahnya puluhan; batas ini hanya pengaman.
const BATAS_DAFTAR = 500;

export type PenggunaRingkas = Awaited<ReturnType<typeof ambilDaftarPengguna>>[number];

/** Daftar semua akun untuk halaman Akun Pengguna. Hanya Pemilik. */
export async function ambilDaftarPengguna() {
  await requirePermission({ user: ["list"] });

  return prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      banned: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    take: BATAS_DAFTAR,
  });
}
