import "server-only";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

/** Pengingat tagihan yang belum ditutup, untuk beranda penghuni. ID pengguna dari sesi. */
export async function ambilPengingatSaya() {
  const session = await requirePermission({ tagihan: ["read-own"] });
  return prisma.notifikasi.findMany({
    where: { userId: session.user.id, tipe: "PENGINGAT_TAGIHAN", dibacaPada: null },
    select: { id: true, judul: true, pesan: true, tautan: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 3,
  });
}

export type PengingatSaya = Awaited<ReturnType<typeof ambilPengingatSaya>>[number];
