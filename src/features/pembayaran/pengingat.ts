import { formatRupiah, formatTanggal } from "@/lib/format";

import { labelPeriode } from "./periode";

/**
 * Aturan dan isi pengingat tagihan (TASKS.md 1.4.3). Fungsi murni, diuji di
 * tests/unit/pengingat-tagihan.test.ts. Pengiriman ada di src/server/jobs/pengingat-tagihan.ts.
 */

/** Pengingat dikirim saat jatuh tempo tinggal sekian hari (H-3). */
export const HARI_PENGINGAT = 3;

const SEHARI_MS = 86_400_000;

/** Selisih hari kalender antara dua tanggal @db.Date (jam 00:00 UTC). */
export function sisaHari(jatuhTempo: Date, hariIni: Date): number {
  return Math.round((jatuhTempo.getTime() - hariIni.getTime()) / SEHARI_MS);
}

/**
 * Rentang jatuh tempo yang diingatkan pada `hariIni`: hari ini sampai H+3.
 * Normalnya job harian menemukan tagihan tepat di H-3. Jika job sempat tidak jalan
 * (server mati), tagihan yang terlewat tetap diingatkan di H-2 sampai hari H, bukan dilupakan.
 */
export function rentangPengingat(hariIni: Date): { dari: Date; sampai: Date } {
  return { dari: hariIni, sampai: new Date(hariIni.getTime() + HARI_PENGINGAT * SEHARI_MS) };
}

/** Anchor kartu tagihan di halaman Tagihan penghuni (id judul di KartuTagihan). */
export function tautanTagihan(tagihanId: string): string {
  return `/penghuni/tagihan#tagihan-${tagihanId}`;
}

function kapan(sisa: number): string {
  if (sisa <= 0) return "hari ini";
  if (sisa === 1) return "besok";
  return `${sisa} hari lagi`;
}

export function isiPengingat(
  tagihan: { tahun: number; bulan: number; nominal: number; jatuhTempo: Date },
  hariIni: Date,
): { judul: string; pesan: string } {
  const periode = labelPeriode({ tahun: tagihan.tahun, bulan: tagihan.bulan });
  return {
    judul: `Tagihan ${periode} jatuh tempo ${kapan(sisaHari(tagihan.jatuhTempo, hariIni))}`,
    pesan: `Sewa ${formatRupiah(tagihan.nominal)} jatuh tempo ${formatTanggal(tagihan.jatuhTempo)}. Transfer lalu unggah bukti bayarnya supaya tidak terlambat.`,
  };
}
