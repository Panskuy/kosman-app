/**
 * Susunan laporan keuangan bulanan (deliverable 3.9). Fungsi murni, diuji di tests/unit/laporan.test.ts.
 * Hasilnya dipakai tiga tampilan: halaman web, PDF, dan Excel, jadi tanggal dan uang dibiarkan mentah.
 */
import type { JenisTransaksi, StatusTagihan } from "@prisma/client";

import { labelPeriode, type Periode } from "@/features/pembayaran/periode";

type TransaksiMasuk = {
  id: string;
  jenis: JenisTransaksi;
  nominal: number;
  tanggal: Date;
  keterangan: string | null;
  kategori: { nama: string; kode: string | null };
};

type TunggakanMasuk = {
  id: string;
  tahun: number;
  bulan: number;
  nominal: number;
  jatuhTempo: Date;
  status: StatusTagihan;
  penghuni: { tanggalKeluar: Date | null; user: { name: string }; kamar: { nomor: string } | null };
};

/** Kategori pemasukan menurut kode sistemnya (lihat prisma/seed.ts). Selain Sewa dan Deposit = pemasukan lain. */
export function kelompokPemasukan(kode: string | null): "sewa" | "deposit" | "lain" {
  if (kode === "SEWA") return "sewa";
  if (kode === "DEPOSIT") return "deposit";
  return "lain";
}

export function susunLaporan(masukan: {
  periode: Periode;
  transaksi: TransaksiMasuk[];
  jumlahTransaksi: number;
  tunggakan: TunggakanMasuk[];
  hariIni: Date;
}) {
  const { periode, transaksi, tunggakan, hariIni } = masukan;

  const pemasukan = { sewa: 0, deposit: 0, lain: 0, total: 0 };
  const perKategori = new Map<string, { kategori: string; total: number; jumlah: number }>();
  let totalPengeluaran = 0;

  for (const t of transaksi) {
    if (t.jenis === "PEMASUKAN") {
      pemasukan[kelompokPemasukan(t.kategori.kode)] += t.nominal;
      pemasukan.total += t.nominal;
    } else {
      totalPengeluaran += t.nominal;
      const baris = perKategori.get(t.kategori.nama) ?? { kategori: t.kategori.nama, total: 0, jumlah: 0 };
      baris.total += t.nominal;
      baris.jumlah += 1;
      perKategori.set(t.kategori.nama, baris);
    }
  }

  const daftarTunggakan = tunggakan.map((t) => ({
    id: t.id,
    nama: t.penghuni.user.name,
    kamar: t.penghuni.kamar?.nomor ?? null,
    sudahKeluar: t.penghuni.tanggalKeluar !== null,
    periode: labelPeriode(t),
    nominal: t.nominal,
    jatuhTempo: t.jatuhTempo,
    status: t.status,
    lewatJatuhTempo: t.jatuhTempo.getTime() < hariIni.getTime(),
  }));

  return {
    periode,
    label: labelPeriode(periode),
    pemasukan,
    pengeluaran: {
      total: totalPengeluaran,
      perKategori: [...perKategori.values()].sort((a, b) => b.total - a.total || a.kategori.localeCompare(b.kategori)),
    },
    selisih: pemasukan.total - totalPengeluaran,
    tunggakan: { daftar: daftarTunggakan, total: daftarTunggakan.reduce((n, t) => n + t.nominal, 0) },
    transaksi: transaksi.map((t) => ({
      id: t.id,
      tanggal: t.tanggal,
      jenis: t.jenis,
      kategori: t.kategori.nama,
      keterangan: t.keterangan,
      nominal: t.nominal,
    })),
    /** Riwayat transaksi tidak lengkap (lebih dari batas). Total di atas juga hanya dari yang terambil. */
    terpotong: masukan.jumlahTransaksi > transaksi.length,
  };
}

export type Laporan = ReturnType<typeof susunLaporan>;
