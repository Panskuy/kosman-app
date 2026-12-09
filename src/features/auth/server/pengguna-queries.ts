import "server-only";

import { potongHalaman } from "@/lib/halaman";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const PER_HALAMAN_PENGGUNA = 20;

export type PenggunaRingkas = Awaited<ReturnType<typeof ambilDaftarPengguna>>["users"][number];

/** Daftar akun untuk halaman Akun Pengguna, per halaman. Hanya Pemilik. */
export async function ambilDaftarPengguna(halamanDiminta: number) {
  await requirePermission({ user: ["list"] });

  const total = await prisma.user.count();
  const { halaman, jumlahHalaman, skip, take } = potongHalaman(total, halamanDiminta, PER_HALAMAN_PENGGUNA);

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      banned: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { name: "asc" }, { id: "asc" }],
    skip,
    take,
  });
  return { users, total, halaman, jumlahHalaman };
}
