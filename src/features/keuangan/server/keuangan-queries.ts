import "server-only";

import { geserPeriode, type Periode } from "@/features/pembayaran/periode";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

import { kategoriSistem } from "../schemas/keuangan-schema";

const BATAS_PER_BULAN = 500;

/** Batas tanggal satu periode: [awal, akhir) sebagai tanggal UTC (format kolom @db.Date). */
export function rentangPeriode(p: Periode) {
  const berikut = geserPeriode(p, 1);
  return {
    gte: new Date(Date.UTC(p.tahun, p.bulan - 1, 1)),
    lt: new Date(Date.UTC(berikut.tahun, berikut.bulan - 1, 1)),
  };
}

/** Kategori aktif yang boleh dipilih untuk transaksi manual (tanpa kategori sistem Sewa dan Deposit). */
export async function ambilKategoriManual() {
  await requirePermission({ keuangan: ["create"] });
  const data = await prisma.kategoriKeuangan.findMany({
    where: { aktif: true },
    select: { id: true, nama: true, jenis: true, kode: true },
    orderBy: [{ jenis: "asc" }, { nama: "asc" }],
  });
  return data.filter((k) => !kategoriSistem(k.kode)).map((k) => ({ id: k.id, nama: k.nama, jenis: k.jenis }));
}

export type KategoriPilihan = Awaited<ReturnType<typeof ambilKategoriManual>>[number];

/** Transaksi satu bulan (terbaru di atas) beserta total pemasukan dan pengeluaran. Hanya Pemilik. */
export async function ambilTransaksiPeriode(periode: Periode) {
  await requirePermission({ keuangan: ["read"] });
  const where = { tanggal: rentangPeriode(periode) };

  const [transaksi, total, jumlah] = await Promise.all([
    prisma.transaksiKeuangan.findMany({
      where,
      select: {
        id: true,
        jenis: true,
        nominal: true,
        tanggal: true,
        keterangan: true,
        pembayaranId: true,
        bookingId: true,
        kategori: { select: { nama: true } },
        dicatatOleh: { select: { name: true } },
      },
      orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
      take: BATAS_PER_BULAN,
    }),
    prisma.transaksiKeuangan.groupBy({ by: ["jenis"], where, _sum: { nominal: true } }),
    prisma.transaksiKeuangan.count({ where }),
  ]);

  const jumlahJenis = (j: "PEMASUKAN" | "PENGELUARAN") => total.find((t) => t.jenis === j)?._sum.nominal ?? 0;
  const pemasukan = jumlahJenis("PEMASUKAN");
  const pengeluaran = jumlahJenis("PENGELUARAN");

  return {
    transaksi: transaksi.map(({ pembayaranId, bookingId, ...t }) => ({
      ...t,
      otomatis: pembayaranId !== null || bookingId !== null,
    })),
    jumlah,
    terpotong: jumlah > transaksi.length,
    total: { pemasukan, pengeluaran, selisih: pemasukan - pengeluaran },
  };
}

export type TransaksiTampil = Awaited<ReturnType<typeof ambilTransaksiPeriode>>["transaksi"][number];

/** Satu transaksi manual untuk diubah. null jika tidak ada atau dicatat otomatis oleh sistem. */
export async function ambilTransaksiManual(id: string) {
  await requirePermission({ keuangan: ["update"] });
  return prisma.transaksiKeuangan.findFirst({
    where: { id, pembayaranId: null, bookingId: null },
    select: { id: true, nominal: true, tanggal: true, keterangan: true, kategoriId: true },
  });
}

const BATAS_LAPORAN = 5000;

/** Semua transaksi satu bulan untuk laporan (1.4.7), urut tanggal. `jumlah` = total sebenarnya. */
export async function ambilTransaksiLaporan(periode: Periode) {
  await requirePermission({ keuangan: ["read"] });
  const where = { tanggal: rentangPeriode(periode) };

  const [transaksi, jumlah] = await Promise.all([
    prisma.transaksiKeuangan.findMany({
      where,
      select: {
        id: true,
        jenis: true,
        nominal: true,
        tanggal: true,
        keterangan: true,
        kategori: { select: { nama: true, kode: true } },
      },
      orderBy: [{ tanggal: "asc" }, { createdAt: "asc" }],
      take: BATAS_LAPORAN,
    }),
    prisma.transaksiKeuangan.count({ where }),
  ]);
  return { transaksi, jumlah };
}

export type TransaksiLaporan = Awaited<ReturnType<typeof ambilTransaksiLaporan>>["transaksi"][number];
