import "server-only";

import type { StatusKamar } from "@prisma/client";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { urlFile } from "@/server/storage";

// Urutan tampil di halaman publik: yang kosong dulu.
const URUTAN_STATUS: Record<StatusKamar, number> = { KOSONG: 0, TERBOOKING: 1, TERISI: 2 };

const BATAS_DAFTAR = 300; // jumlah kamar satu kos tidak akan mendekati ini

// ---------------------------------------------------------------------------
// ADMIN (Pemilik & Penjaga)
// ---------------------------------------------------------------------------

export async function ambilDaftarKamarAdmin(filter?: { status?: StatusKamar }) {
  await requirePermission({ kamar: ["update-status"] });

  const kamar = await prisma.kamar.findMany({
    where: filter?.status ? { status: filter.status } : undefined,
    select: {
      id: true,
      nomor: true,
      slug: true,
      tipe: true,
      harga: true,
      status: true,
      _count: { select: { foto: true } },
    },
    orderBy: { nomor: "asc" },
    take: BATAS_DAFTAR,
  });

  return kamar.map(({ _count, ...k }) => ({ ...k, jumlahFoto: _count.foto }));
}

export async function hitungKamarPerStatus() {
  await requirePermission({ kamar: ["update-status"] });

  const grup = await prisma.kamar.groupBy({ by: ["status"], _count: { _all: true } });
  const hasil: Record<StatusKamar, number> = { KOSONG: 0, TERBOOKING: 0, TERISI: 0 };
  for (const g of grup) hasil[g.status] = g._count._all;
  return hasil;
}

export async function ambilKamarAdmin(slug: string) {
  await requirePermission({ kamar: ["update-status"] });

  const kamar = await prisma.kamar.findUnique({
    where: { slug },
    select: {
      id: true,
      nomor: true,
      slug: true,
      tipe: true,
      harga: true,
      fasilitas: true,
      deskripsi: true,
      status: true,
      updatedAt: true,
      penghuni: { select: { id: true, user: { select: { name: true } } } },
      foto: { select: { id: true, path: true }, orderBy: [{ urutan: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!kamar) return null;

  return { ...kamar, foto: kamar.foto.map((f) => ({ id: f.id, url: urlFile(f.path) })) };
}

export type KamarAdmin = NonNullable<Awaited<ReturnType<typeof ambilKamarAdmin>>>;
export type KamarRingkasAdmin = Awaited<ReturnType<typeof ambilDaftarKamarAdmin>>[number];

// ---------------------------------------------------------------------------
// PUBLIK (calon penghuni, tanpa login)
// Hanya field yang aman dipublikasikan. JANGAN tambahkan relasi penghuni/booking.
// ---------------------------------------------------------------------------

const SELECT_PUBLIK = {
  id: true,
  nomor: true,
  slug: true,
  tipe: true,
  harga: true,
  fasilitas: true,
  deskripsi: true,
  status: true,
  foto: { select: { path: true }, orderBy: [{ urutan: "asc" as const }, { createdAt: "asc" as const }] },
};

export async function ambilDaftarKamarPublik() {
  const kamar = await prisma.kamar.findMany({ select: SELECT_PUBLIK, orderBy: { nomor: "asc" }, take: BATAS_DAFTAR });
  return kamar
    .map(({ foto, ...k }) => ({ ...k, foto: foto.map((f) => urlFile(f.path)) }))
    .sort((a, b) => URUTAN_STATUS[a.status] - URUTAN_STATUS[b.status]);
}

export async function ambilKamarPublik(slug: string) {
  const kamar = await prisma.kamar.findUnique({ where: { slug }, select: SELECT_PUBLIK });
  if (!kamar) return null;
  const { foto, ...k } = kamar;
  return { ...k, foto: foto.map((f) => urlFile(f.path)) };
}

export type KamarPublik = Awaited<ReturnType<typeof ambilDaftarKamarPublik>>[number];
