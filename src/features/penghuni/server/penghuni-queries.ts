import "server-only";

import { roleHasPermission } from "@/config/permissions";
import { potongHalaman } from "@/lib/halaman";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { uraikanKey, urlFile } from "@/server/storage";

const BATAS_DAFTAR = 500;

export type FilterPenghuni = "aktif" | "keluar";

export const PER_HALAMAN_PENGHUNI = 20;

export async function ambilDaftarPenghuni(filter: FilterPenghuni, halamanDiminta: number) {
  await requirePermission({ penghuni: ["read"] });

  const where = { tanggalKeluar: filter === "aktif" ? null : { not: null } };
  const total = await prisma.penghuni.count({ where });
  const { halaman, jumlahHalaman, skip, take } = potongHalaman(total, halamanDiminta, PER_HALAMAN_PENGHUNI);

  const penghuni = await prisma.penghuni.findMany({
    where,
    select: {
      id: true,
      noHp: true,
      tanggalMasuk: true,
      tanggalKeluar: true,
      hariJatuhTempo: true,
      user: { select: { name: true, banned: true } },
      kamar: { select: { id: true, nomor: true, slug: true } },
    },
    orderBy:
      filter === "aktif"
        ? [{ kamar: { nomor: "asc" } }, { id: "asc" }]
        : [{ tanggalKeluar: "desc" }, { id: "asc" }],
    skip,
    take,
  });
  return { penghuni, total, halaman, jumlahHalaman };
}

export type PenghuniRingkas = Awaited<ReturnType<typeof ambilDaftarPenghuni>>["penghuni"][number];

export async function hitungPenghuni() {
  await requirePermission({ penghuni: ["read"] });
  const [aktif, keluar] = await Promise.all([
    prisma.penghuni.count({ where: { tanggalKeluar: null } }),
    prisma.penghuni.count({ where: { tanggalKeluar: { not: null } } }),
  ]);
  return { aktif, keluar };
}

/**
 * Detail penghuni. Foto identitas HANYA ikut jika pemanggil punya izin read-identitas (Pemilik);
 * untuk Penjaga, path file bahkan tidak diambil dari database.
 */
export async function ambilPenghuni(id: string) {
  const session = await requirePermission({ penghuni: ["read"] });
  const bolehLihatIdentitas = roleHasPermission(session.role, { penghuni: ["read-identitas"] });

  const penghuni = await prisma.penghuni.findUnique({
    where: { id },
    select: {
      id: true,
      noHp: true,
      jenisIdentitas: true,
      fotoIdentitasPath: bolehLihatIdentitas,
      kontakDaruratNama: true,
      kontakDaruratHp: true,
      kontakDaruratHubungan: true,
      tanggalMasuk: true,
      tanggalKeluar: true,
      hariJatuhTempo: true,
      user: { select: { id: true, name: true, email: true, banned: true } },
      kamar: { select: { id: true, nomor: true, slug: true } },
      _count: { select: { tagihan: true } },
    },
  });
  if (!penghuni) return null;

  const { fotoIdentitasPath, _count, ...data } = penghuni;
  const key = fotoIdentitasPath ? uraikanKey(fotoIdentitasPath) : null;
  return {
    ...data,
    jumlahTagihan: _count.tagihan,
    fotoIdentitas: key && fotoIdentitasPath ? { url: urlFile(fotoIdentitasPath), pdf: key.ext === "pdf" } : null,
  };
}

export type PenghuniDetail = NonNullable<Awaited<ReturnType<typeof ambilPenghuni>>>;

/** Akun role penghuni yang aktif dan belum punya data penghuni. */
export async function ambilAkunTanpaDataPenghuni() {
  await requirePermission({ penghuni: ["create"] });

  return prisma.user.findMany({
    where: { role: "penghuni", penghuni: null, NOT: { banned: true } },
    select: { id: true, name: true, email: true },
    orderBy: { createdAt: "desc" },
    take: BATAS_DAFTAR,
  });
}

/** Kamar yang bisa ditempati: belum ada penghuni dan statusnya Kosong atau Terbooking. */
export async function ambilKamarTersedia() {
  await requirePermission({ penghuni: ["create"] });

  return prisma.kamar.findMany({
    where: { penghuni: null, status: { in: ["KOSONG", "TERBOOKING"] } },
    select: { id: true, nomor: true, status: true, harga: true },
    orderBy: { nomor: "asc" },
    take: BATAS_DAFTAR,
  });
}

export type KamarTersedia = Awaited<ReturnType<typeof ambilKamarTersedia>>[number];
