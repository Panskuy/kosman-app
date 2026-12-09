import "server-only";

import { roleHasPermission } from "@/config/permissions";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const BATAS_DAFTAR_PENGUMUMAN = 50;

/**
 * Pengumuman terbaru di atas. Nama penulis hanya untuk Pemilik dan Penjaga
 * (yang boleh menulis); penghuni cukup melihat isi dan tanggalnya.
 */
export async function ambilPengumuman(batas = BATAS_DAFTAR_PENGUMUMAN) {
  const session = await requirePermission({ pengumuman: ["read"] });
  const denganPenulis = roleHasPermission(session.role, { pengumuman: ["create"] });

  const data = await prisma.pengumuman.findMany({
    select: { id: true, judul: true, isi: true, createdAt: true, penulis: { select: { name: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: Math.min(Math.max(1, Math.trunc(batas)), BATAS_DAFTAR_PENGUMUMAN),
  });

  return data.map(({ penulis, ...p }) => ({ ...p, penulis: denganPenulis ? penulis.name : null }));
}

export type PengumumanTampil = Awaited<ReturnType<typeof ambilPengumuman>>[number];
