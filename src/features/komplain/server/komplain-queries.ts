import "server-only";

import type { Prisma } from "@prisma/client";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { urlFile } from "@/server/storage";

import { komplainIdSchema } from "../schemas/komplain-schema";

const SELECT_RINGKAS = {
  id: true,
  jenis: true,
  judul: true,
  status: true,
  createdAt: true,
  kamar: { select: { nomor: true } },
} satisfies Prisma.KomplainSelect;

const SELECT_DETAIL = {
  ...SELECT_RINGKAS,
  deskripsi: true,
  selesaiPada: true,
  foto: { select: { id: true, path: true }, orderBy: { createdAt: "asc" } },
  riwayat: {
    select: { id: true, status: true, catatan: true, createdAt: true, oleh: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.KomplainSelect;

type Detail = Prisma.KomplainGetPayload<{ select: typeof SELECT_DETAIL }>;

/** Path storage diganti URL; path mentah tidak dikirim ke komponen. */
function denganUrlFoto<T extends Pick<Detail, "foto">>(k: T): Omit<T, "foto"> & { foto: { id: string; url: string }[] } {
  const { foto, ...sisa } = k;
  return { ...sisa, foto: foto.map((f) => ({ id: f.id, url: urlFile(f.path) })) };
}

// ---------------------------------------------------------------------------
// PENGHUNI: hanya komplain buatannya sendiri
// ---------------------------------------------------------------------------

export async function ambilKomplainSaya() {
  const session = await requirePermission({ komplain: ["create"] });
  return prisma.komplain.findMany({
    where: { pelaporId: session.user.id },
    select: SELECT_RINGKAS,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export type KomplainRingkas = Awaited<ReturnType<typeof ambilKomplainSaya>>[number];

/** Data hunian pelapor untuk form komplain: boleh melapor jika penghuni aktif. */
export async function ambilHunianPelapor() {
  const session = await requirePermission({ komplain: ["create"] });
  const penghuni = await prisma.penghuni.findUnique({
    where: { userId: session.user.id },
    select: { tanggalKeluar: true, kamar: { select: { nomor: true } } },
  });
  return { aktif: Boolean(penghuni && !penghuni.tanggalKeluar), kamarNomor: penghuni?.kamar?.nomor ?? null };
}

export async function ambilDetailKomplainSaya(id: string) {
  const session = await requirePermission({ komplain: ["create"] });
  if (!komplainIdSchema.safeParse(id).success) return null;

  // pelaporId dari sesi: id komplain orang lain menghasilkan null (404), bukan datanya.
  const komplain = await prisma.komplain.findFirst({
    where: { id, pelaporId: session.user.id },
    select: SELECT_DETAIL,
  });
  return komplain ? denganUrlFoto(komplain) : null;
}

export type DetailKomplain = NonNullable<Awaited<ReturnType<typeof ambilDetailKomplainSaya>>>;

// ---------------------------------------------------------------------------
// ADMIN (Pemilik & Penjaga)
// ---------------------------------------------------------------------------

const PELAPOR = {
  pelapor: { select: { name: true, penghuni: { select: { id: true } } } },
} satisfies Prisma.KomplainSelect;

export async function ambilDaftarKomplainAdmin(filter: "aktif" | "selesai") {
  await requirePermission({ komplain: ["read-all"] });
  return prisma.komplain.findMany({
    where: filter === "aktif" ? { status: { not: "SELESAI" } } : { status: "SELESAI" },
    select: { ...SELECT_RINGKAS, ...PELAPOR, selesaiPada: true },
    // Aktif: yang paling lama menunggu di atas. Selesai: yang terakhir diselesaikan di atas.
    orderBy: filter === "aktif" ? { createdAt: "asc" } : { selesaiPada: "desc" },
    take: 100,
  });
}

export type KomplainAdmin = Awaited<ReturnType<typeof ambilDaftarKomplainAdmin>>[number];

export async function hitungKomplainAktif() {
  await requirePermission({ komplain: ["read-all"] });
  return prisma.komplain.count({ where: { status: { not: "SELESAI" } } });
}

export async function ambilDetailKomplainAdmin(id: string) {
  await requirePermission({ komplain: ["read-all"] });
  if (!komplainIdSchema.safeParse(id).success) return null;

  const komplain = await prisma.komplain.findUnique({
    where: { id },
    select: { ...SELECT_DETAIL, ...PELAPOR, kamar: { select: { nomor: true, slug: true } } },
  });
  return komplain ? denganUrlFoto(komplain) : null;
}

export type DetailKomplainAdmin = NonNullable<Awaited<ReturnType<typeof ambilDetailKomplainAdmin>>>;

/**
 * Id kamar yang punya komplain fasilitas belum selesai, untuk penanda di dashboard (1.4.8).
 * ASUMSI (PRD Q16): "komplain aktif" = status belum SELESAI.
 */
export async function ambilKamarDenganKomplainAktif(): Promise<Set<string>> {
  await requirePermission({ komplain: ["read-all"] });
  const baris = await prisma.komplain.findMany({
    where: { jenis: "KAMAR", status: { not: "SELESAI" }, kamarId: { not: null } },
    select: { kamarId: true },
    distinct: ["kamarId"],
  });
  return new Set(baris.flatMap((b) => (b.kamarId ? [b.kamarId] : [])));
}
