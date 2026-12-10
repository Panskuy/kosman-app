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
      pasanganNama: true,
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

/** URL file identitas privat; null jika path tidak diambil (bukan Pemilik) atau tidak sah. */
function infoFileIdentitas(path: string | null | undefined) {
  const key = path ? uraikanKey(path) : null;
  return key && path ? { url: urlFile(path), pdf: key.ext === "pdf" } : null;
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
      jenisKelamin: true,
      fotoIdentitasPath: bolehLihatIdentitas,
      pasanganNama: true,
      pasanganNoHp: true,
      pasanganJenisKelamin: true,
      pasanganFotoIdentitasPath: bolehLihatIdentitas,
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

  const { fotoIdentitasPath, pasanganFotoIdentitasPath, _count, ...data } = penghuni;
  return {
    ...data,
    jumlahTagihan: _count.tagihan,
    fotoIdentitas: infoFileIdentitas(fotoIdentitasPath),
    fotoPasangan: infoFileIdentitas(pasanganFotoIdentitasPath),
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

/**
 * Data hunian milik penghuni yang sedang login, untuk halaman Profil.
 * ID diambil dari sesi (cegah IDOR). Path foto identitas tidak pernah dipilih:
 * penghuni hanya diberi tahu jenis identitas yang tersimpan.
 */
export async function ambilProfilSaya() {
  const session = await requirePermission({ penghuni: ["read-own"] });
  const penghuni = await prisma.penghuni.findUnique({
    where: { userId: session.user.id },
    select: {
      noHp: true,
      jenisIdentitas: true,
      jenisKelamin: true,
      kontakDaruratNama: true,
      kontakDaruratHp: true,
      kontakDaruratHubungan: true,
      tanggalMasuk: true,
      hariJatuhTempo: true,
      pasanganNama: true,
      pasanganNoHp: true,
      pasanganJenisKelamin: true,
      kamar: { select: { nomor: true, slug: true, tipe: true, harga: true, panjangCm: true, lebarCm: true } },
    },
  });
  return { user: { name: session.user.name, email: session.user.email }, penghuni };
}
