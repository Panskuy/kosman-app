import "server-only";

import type { Prisma, StatusKamar, TipeKamar } from "@prisma/client";

import { potongHalaman } from "@/lib/halaman";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { urlFile } from "@/server/storage";

const BATAS_DAFTAR = 300; // jumlah kamar satu kos tidak akan mendekati ini

// ---------------------------------------------------------------------------
// ADMIN (Pemilik & Penjaga)
// ---------------------------------------------------------------------------

export const PER_HALAMAN_KAMAR_ADMIN = 20;

export async function ambilDaftarKamarAdmin(filter: { status?: StatusKamar; halaman: number }) {
  await requirePermission({ kamar: ["update-status"] });

  const where = filter.status ? { status: filter.status } : undefined;
  const total = await prisma.kamar.count({ where });
  const potong = potongHalaman(total, filter.halaman, PER_HALAMAN_KAMAR_ADMIN);

  const kamar = await prisma.kamar.findMany({
    where,
    select: {
      id: true,
      nomor: true,
      slug: true,
      tipe: true,
      harga: true,
      panjangCm: true,
      lebarCm: true,
      status: true,
      penghuni: { select: { id: true } },
      _count: { select: { foto: true } },
    },
    orderBy: [{ nomor: "asc" }, { id: "asc" }],
    skip: potong.skip,
    take: potong.take,
  });

  return {
    kamar: kamar.map(({ _count, ...k }) => ({ ...k, jumlahFoto: _count.foto })),
    total,
    halaman: potong.halaman,
    jumlahHalaman: potong.jumlahHalaman,
  };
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
      panjangCm: true,
      lebarCm: true,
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
export type KamarRingkasAdmin = Awaited<ReturnType<typeof ambilDaftarKamarAdmin>>["kamar"][number];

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
  panjangCm: true,
  lebarCm: true,
  fasilitas: true,
  deskripsi: true,
  status: true,
  foto: { select: { path: true }, orderBy: [{ urutan: "asc" as const }, { createdAt: "asc" as const }] },
};

export const PER_HALAMAN_KAMAR_PUBLIK = 12;

/** Kartu kamar kosong di katalog publik, per halaman, bisa disaring per tipe. */
/** Urutan daftar kamar publik. "nomor" adalah bawaan. */
export const URUTAN_KAMAR_PUBLIK = ["nomor", "harga-naik", "harga-turun"] as const;
export type UrutanKamarPublik = (typeof URUTAN_KAMAR_PUBLIK)[number];

const ORDER_BY_URUTAN = {
  nomor: [{ nomor: "asc" }, { id: "asc" }],
  "harga-naik": [{ harga: "asc" }, { nomor: "asc" }, { id: "asc" }],
  "harga-turun": [{ harga: "desc" }, { nomor: "asc" }, { id: "asc" }],
} satisfies Record<UrutanKamarPublik, Prisma.KamarOrderByWithRelationInput[]>;

export async function ambilKamarKosongPublik(filter: { tipe?: TipeKamar; urutan?: UrutanKamarPublik; halaman: number }) {
  const where = { status: "KOSONG" as const, ...(filter.tipe && { tipe: filter.tipe }) };
  const total = await prisma.kamar.count({ where });
  const potong = potongHalaman(total, filter.halaman, PER_HALAMAN_KAMAR_PUBLIK);

  const kamar = await prisma.kamar.findMany({
    where,
    select: SELECT_PUBLIK,
    orderBy: ORDER_BY_URUTAN[filter.urutan ?? "nomor"],
    skip: potong.skip,
    take: potong.take,
  });
  return {
    kamar: kamar.map(({ foto, ...k }) => ({ ...k, foto: foto.map((f) => urlFile(f.path)) })),
    total,
    halaman: potong.halaman,
    jumlahHalaman: potong.jumlahHalaman,
  };
}

/** Jumlah kamar kosong dan nomor kamar yang tidak kosong (untuk bagian "Kamar lainnya"). */
export async function ambilRingkasanKamarPublik() {
  const [kosong, lain] = await Promise.all([
    prisma.kamar.count({ where: { status: "KOSONG" } }),
    prisma.kamar.findMany({
      where: { status: { not: "KOSONG" } },
      select: { nomor: true, status: true },
      orderBy: { nomor: "asc" },
      take: BATAS_DAFTAR,
    }),
  ]);
  return {
    kosong,
    dipesan: lain.filter((k) => k.status === "TERBOOKING").map((k) => k.nomor),
    terisi: lain.filter((k) => k.status === "TERISI").map((k) => k.nomor),
  };
}

/** Sampai `jumlah` kamar kosong selain kamar yang sedang dilihat; tipe yang sama didahulukan. */
export async function ambilKamarKosongLain(kamar: { id: string; tipe: TipeKamar }, jumlah = 3) {
  const ambil = (tipeSama: boolean, take: number) =>
    prisma.kamar.findMany({
      where: { status: "KOSONG", id: { not: kamar.id }, tipe: tipeSama ? kamar.tipe : { not: kamar.tipe } },
      select: SELECT_PUBLIK,
      orderBy: [{ nomor: "asc" }, { id: "asc" }],
      take,
    });
  const sama = await ambil(true, jumlah);
  const lain = sama.length < jumlah ? await ambil(false, jumlah - sama.length) : [];
  return [...sama, ...lain].map(({ foto, ...k }) => ({ ...k, foto: foto.map((f) => urlFile(f.path)) }));
}

export async function ambilKamarPublik(slug: string) {
  const kamar = await prisma.kamar.findUnique({ where: { slug }, select: SELECT_PUBLIK });
  if (!kamar) return null;
  const { foto, ...k } = kamar;
  return { ...k, foto: foto.map((f) => urlFile(f.path)) };
}

export type KamarPublik = Awaited<ReturnType<typeof ambilKamarKosongPublik>>["kamar"][number];

/** Semua kamar untuk papan status dan perbandingan tipe di landing page. Tanpa data penghuni. */
export async function ambilPapanKamar() {
  return prisma.kamar.findMany({
    select: { nomor: true, slug: true, status: true, tipe: true, harga: true, fasilitas: true },
    orderBy: { nomor: "asc" },
    take: BATAS_DAFTAR,
  });
}

export type PapanKamarItem = Awaited<ReturnType<typeof ambilPapanKamar>>[number];
