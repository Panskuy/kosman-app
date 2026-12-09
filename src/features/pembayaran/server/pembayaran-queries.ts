import "server-only";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { uraikanKey, urlFile } from "@/server/storage";

import { wajibDitagih, type Periode } from "../periode";

const BATAS_TAGIHAN_SAYA = 24; // dua tahun terakhir
const BATAS_ANTREAN = 50;
const BATAS_PERIODE = 1000;
export const PER_HALAMAN_RIWAYAT = 20;

/** Path storage -> tautan file yang dicek izinnya di /api/files. Path mentah tidak dikirim ke client. */
function bukti(path: string) {
  const key = uraikanKey(path);
  return key ? { url: urlFile(path), pdf: key.ext === "pdf" } : null;
}

export type Bukti = ReturnType<typeof bukti>;

// ---------------------------------------------------------------------------
// Penghuni
// ---------------------------------------------------------------------------

/** Tagihan milik penghuni yang login, terbaru di atas, beserta riwayat unggahan buktinya. */
export async function ambilTagihanSaya() {
  const session = await requirePermission({ tagihan: ["read-own"] });

  // ID selalu dari sesi (cegah IDOR).
  const penghuni = await prisma.penghuni.findUnique({
    where: { userId: session.user.id },
    select: { id: true, hariJatuhTempo: true, kamar: { select: { nomor: true } } },
  });
  if (!penghuni) return { penghuni: null, tagihan: [] };

  const tagihan = await prisma.tagihan.findMany({
    where: { penghuniId: penghuni.id },
    select: {
      id: true,
      tahun: true,
      bulan: true,
      nominal: true,
      jatuhTempo: true,
      status: true,
      pembayaran: {
        select: { id: true, status: true, alasanPenolakan: true, createdAt: true, diverifikasiPada: true, buktiPath: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
    orderBy: [{ tahun: "desc" }, { bulan: "desc" }],
    take: BATAS_TAGIHAN_SAYA,
  });

  return {
    penghuni: { hariJatuhTempo: penghuni.hariJatuhTempo, kamarNomor: penghuni.kamar?.nomor ?? null },
    tagihan: tagihan.map((t) => ({
      ...t,
      pembayaran: t.pembayaran.map(({ buktiPath, ...p }) => ({ ...p, bukti: bukti(buktiPath) })),
    })),
  };
}

export type TagihanSaya = Awaited<ReturnType<typeof ambilTagihanSaya>>["tagihan"][number];

// ---------------------------------------------------------------------------
// Pemilik & Penjaga
// ---------------------------------------------------------------------------

/** Bukti bayar yang menunggu verifikasi, yang paling lama menunggu di atas. Hanya Pemilik. */
export async function ambilAntreanVerifikasi() {
  await requirePermission({ tagihan: ["verify"] });

  const data = await prisma.pembayaran.findMany({
    where: { status: "MENUNGGU" },
    select: {
      id: true,
      nominal: true,
      createdAt: true,
      buktiPath: true,
      tagihan: {
        select: {
          tahun: true,
          bulan: true,
          nominal: true,
          jatuhTempo: true,
          penghuni: { select: { user: { select: { name: true } }, kamar: { select: { nomor: true } } } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
    take: BATAS_ANTREAN,
  });

  return data.map(({ buktiPath, ...p }) => ({ ...p, bukti: bukti(buktiPath) }));
}

export type ItemAntrean = Awaited<ReturnType<typeof ambilAntreanVerifikasi>>[number];

/**
 * Status tagihan satu periode untuk semua penghuni (Pemilik dan Penjaga).
 * `belumDitagih` = penghuni aktif yang seharusnya sudah punya tagihan periode ini tetapi belum.
 */
export async function ambilStatusPeriode(periode: Periode) {
  await requirePermission({ tagihan: ["read-all"] });

  const [tagihan, aktif] = await Promise.all([
    prisma.tagihan.findMany({
      where: { tahun: periode.tahun, bulan: periode.bulan },
      select: {
        id: true,
        nominal: true,
        jatuhTempo: true,
        status: true,
        penghuni: {
          select: { id: true, tanggalKeluar: true, user: { select: { name: true } }, kamar: { select: { nomor: true } } },
        },
      },
      orderBy: [{ jatuhTempo: "asc" }, { createdAt: "asc" }],
      take: BATAS_PERIODE,
    }),
    prisma.penghuni.findMany({
      where: { tanggalKeluar: null, kamarId: { not: null } },
      select: {
        tanggalMasuk: true,
        hariJatuhTempo: true,
        _count: { select: { tagihan: { where: { tahun: periode.tahun, bulan: periode.bulan } } } },
      },
      take: BATAS_PERIODE,
    }),
  ]);

  const belumDitagih = aktif.filter((p) => p._count.tagihan === 0 && wajibDitagih(p, periode)).length;
  return { tagihan, belumDitagih };
}

export type TagihanPeriode = Awaited<ReturnType<typeof ambilStatusPeriode>>["tagihan"][number];

/** Riwayat semua unggahan bukti bayar, terbaru di atas, per halaman. Hanya Pemilik. */
export async function ambilRiwayatPembayaran(halaman: number) {
  await requirePermission({ tagihan: ["read-riwayat"] });

  const [data, total] = await Promise.all([
    prisma.pembayaran.findMany({
      select: {
        id: true,
        nominal: true,
        status: true,
        alasanPenolakan: true,
        createdAt: true,
        diverifikasiPada: true,
        buktiPath: true,
        diverifikasiOleh: { select: { name: true } },
        tagihan: {
          select: {
            tahun: true,
            bulan: true,
            penghuni: { select: { user: { select: { name: true } }, kamar: { select: { nomor: true } } } },
          },
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (halaman - 1) * PER_HALAMAN_RIWAYAT,
      take: PER_HALAMAN_RIWAYAT,
    }),
    prisma.pembayaran.count(),
  ]);

  return {
    data: data.map(({ buktiPath, ...p }) => ({ ...p, bukti: bukti(buktiPath) })),
    total,
    jumlahHalaman: Math.max(1, Math.ceil(total / PER_HALAMAN_RIWAYAT)),
  };
}

export type ItemRiwayat = Awaited<ReturnType<typeof ambilRiwayatPembayaran>>["data"][number];

const BATAS_TUNGGAKAN = 1000;

/**
 * Tagihan yang belum lunas (belum bayar atau menunggu verifikasi) untuk periode `sampai` dan sebelumnya,
 * menurut status saat ini. Dipakai laporan keuangan bulanan (1.4.7). Paling lama jatuh tempo di atas.
 */
export async function ambilTunggakan(sampai: Periode) {
  await requirePermission({ tagihan: ["read-all"] });

  return prisma.tagihan.findMany({
    where: {
      status: { not: "LUNAS" },
      OR: [{ tahun: { lt: sampai.tahun } }, { tahun: sampai.tahun, bulan: { lte: sampai.bulan } }],
    },
    select: {
      id: true,
      tahun: true,
      bulan: true,
      nominal: true,
      jatuhTempo: true,
      status: true,
      penghuni: { select: { tanggalKeluar: true, user: { select: { name: true } }, kamar: { select: { nomor: true } } } },
    },
    orderBy: [{ jatuhTempo: "asc" }, { createdAt: "asc" }],
    take: BATAS_TUNGGAKAN,
  });
}

export type Tunggakan = Awaited<ReturnType<typeof ambilTunggakan>>[number];
