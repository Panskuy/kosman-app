import "server-only";

import type { Prisma } from "@prisma/client";

import { roleHasPermission, type Permission } from "@/config/permissions";
import { hariIniWib, periodeBerjalan } from "@/features/pembayaran/periode";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { uraikanKey, urlFile } from "@/server/storage";

import { ringkasStatusKamar, statusBayarBulanIni, susunTindakan, urutkanNomor } from "../rekap";

/*
 * Dashboard adalah rekap BACA lintas modul (deliverable 3.10). Datanya diambil di sini dalam
 * sedikit query agar satu layar konsisten; semua perubahan data tetap lewat Server Action modulnya.
 */

const BATAS_KAMAR = 500;
const BATAS_KOMPLAIN_KAMAR = 5;
const BATAS_ITEM_TINDAKAN = 50;

/** Dashboard memuat data penghuni, tagihan, dan komplain, jadi semua izin baca itu wajib ada. */
const IZIN_DASHBOARD = {
  dashboard: ["read"],
  penghuni: ["read"],
  tagihan: ["read-all"],
  komplain: ["read-all"],
} satisfies Permission;

/** Komplain yang membuat kamar ditandai di dashboard (TASKS.md §9 Q16: aktif = belum Selesai). */
const KOMPLAIN_AKTIF = { jenis: "KAMAR", status: { not: "SELESAI" } } satisfies Prisma.KomplainWhereInput;

/**
 * Semua kamar beserta status, harga, fasilitas, penghuni (jika ada), status bayar bulan berjalan,
 * dan komplain aktif. Foto identitas HANYA untuk role dengan izin read-identitas (Pemilik); untuk
 * Penjaga, path file bahkan tidak diambil dari database.
 */
export async function ambilRekapKamar(sekarang = new Date()) {
  const session = await requirePermission(IZIN_DASHBOARD);
  const bolehLihatIdentitas = roleHasPermission(session.role, { penghuni: ["read-identitas"] });

  const periode = periodeBerjalan(sekarang);
  const hariIni = hariIniWib(sekarang);

  const data = await prisma.kamar.findMany({
    select: {
      id: true,
      nomor: true,
      slug: true,
      tipe: true,
      harga: true,
      fasilitas: true,
      status: true,
      penghuni: {
        select: {
          id: true,
          noHp: true,
          jenisIdentitas: true,
          fotoIdentitasPath: bolehLihatIdentitas,
          tanggalMasuk: true,
          hariJatuhTempo: true,
          user: { select: { name: true } },
          tagihan: {
            where: { tahun: periode.tahun, bulan: periode.bulan },
            select: { status: true, nominal: true, jatuhTempo: true },
            take: 1,
          },
        },
      },
      komplain: {
        where: KOMPLAIN_AKTIF,
        select: { id: true, judul: true, status: true, createdAt: true },
        orderBy: { createdAt: "asc" },
        take: BATAS_KOMPLAIN_KAMAR,
      },
      _count: { select: { komplain: { where: KOMPLAIN_AKTIF } } },
    },
    take: BATAS_KAMAR,
  });

  const kamar = urutkanNomor(data).map(({ penghuni, komplain, _count, ...k }) => {
    if (!penghuni) return { ...k, komplainAktif: { jumlah: _count.komplain, daftar: komplain }, penghuni: null };

    const { fotoIdentitasPath, tagihan, user, ...p } = penghuni;
    const tagihanIni = tagihan[0] ?? null;
    const key = fotoIdentitasPath ? uraikanKey(fotoIdentitasPath) : null;
    return {
      ...k,
      komplainAktif: { jumlah: _count.komplain, daftar: komplain },
      penghuni: {
        ...p,
        nama: user.name,
        tagihan: tagihanIni,
        bayar: statusBayarBulanIni({ ...p, tagihan: tagihanIni }, periode, hariIni),
        fotoIdentitas: key && fotoIdentitasPath ? { url: urlFile(fotoIdentitasPath), pdf: key.ext === "pdf" } : null,
      },
    };
  });

  return { periode, kamar, ringkas: ringkasStatusKamar(kamar), bolehLihatIdentitas };
}

export type RekapKamar = Awaited<ReturnType<typeof ambilRekapKamar>>["kamar"][number];

/**
 * Pekerjaan yang menunggu, paling lama di depan: bukti bayar (hanya Pemilik, yang berhak memverifikasi),
 * komplain yang belum ditanggapi, dan tagihan yang lewat jatuh tempo.
 */
export async function ambilPerluTindakan(sekarang = new Date()) {
  const session = await requirePermission(IZIN_DASHBOARD);
  const bolehVerifikasi = roleHasPermission(session.role, { tagihan: ["verify"] });
  const hariIni = hariIniWib(sekarang);

  const whereTagihan = { status: "BELUM_BAYAR", jatuhTempo: { lt: hariIni } } satisfies Prisma.TagihanWhereInput;
  const whereKomplain = { status: "DITERIMA" } satisfies Prisma.KomplainWhereInput;
  const kamarPenghuni = { select: { kamar: { select: { nomor: true } } } } as const;

  const [bukti, jumlahBukti, komplain, jumlahKomplain, tagihan, jumlahTagihan] = await Promise.all([
    bolehVerifikasi
      ? prisma.pembayaran.findMany({
          where: { status: "MENUNGGU" },
          select: { createdAt: true, tagihan: { select: { penghuni: kamarPenghuni } } },
          orderBy: { createdAt: "asc" },
          take: BATAS_ITEM_TINDAKAN,
        })
      : Promise.resolve([]),
    bolehVerifikasi ? prisma.pembayaran.count({ where: { status: "MENUNGGU" } }) : Promise.resolve(0),
    prisma.komplain.findMany({
      where: whereKomplain,
      select: { id: true, judul: true, createdAt: true, kamar: { select: { nomor: true } } },
      orderBy: { createdAt: "asc" },
      take: BATAS_ITEM_TINDAKAN,
    }),
    prisma.komplain.count({ where: whereKomplain }),
    prisma.tagihan.findMany({
      where: whereTagihan,
      select: { tahun: true, bulan: true, jatuhTempo: true, penghuni: kamarPenghuni },
      orderBy: [{ jatuhTempo: "asc" }, { createdAt: "asc" }],
      take: BATAS_ITEM_TINDAKAN,
    }),
    prisma.tagihan.count({ where: whereTagihan }),
  ]);

  // TODO(1.4.1): baris "Booking menunggu verifikasi DP" (tombol utama "Verifikasi DP" hanya untuk Pemilik;
  // Penjaga melihat barisnya tanpa tombol, DESIGN.md §6.6) setelah modul booking dibuat.
  return susunTindakan({
    bukti: bolehVerifikasi
      ? {
          jumlah: jumlahBukti,
          item: bukti.map((b) => ({ dikirim: b.createdAt, kamar: b.tagihan.penghuni.kamar?.nomor ?? null })),
        }
      : null,
    komplain: {
      jumlah: jumlahKomplain,
      item: komplain.map((k) => ({ id: k.id, judul: k.judul, dilaporkan: k.createdAt, kamar: k.kamar?.nomor ?? null })),
    },
    tagihan: {
      jumlah: jumlahTagihan,
      item: tagihan.map((t) => ({ ...t, kamar: t.penghuni.kamar?.nomor ?? null })),
    },
  });
}
