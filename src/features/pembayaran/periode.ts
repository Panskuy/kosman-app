/**
 * Aturan periode tagihan bulanan. Fungsi murni (tanpa database), dipakai server dan client,
 * dan diuji di tests/unit/pembayaran.test.ts.
 */
export type Periode = { tahun: number; bulan: number }; // bulan 1–12

const ZONA = "Asia/Jakarta";
const isoJakarta = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" });
const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

/** Tanggal hari ini menurut WIB, sebagai Date jam 00:00 UTC (format kolom @db.Date). */
export function hariIniWib(sekarang = new Date()): Date {
  return new Date(`${isoJakarta.format(sekarang)}T00:00:00Z`);
}

/** Periode (bulan berjalan) menurut WIB. */
export function periodeBerjalan(sekarang = new Date()): Periode {
  const hari = hariIniWib(sekarang);
  return { tahun: hari.getUTCFullYear(), bulan: hari.getUTCMonth() + 1 };
}

export function geserPeriode(p: Periode, jumlahBulan: number): Periode {
  const indeks = p.tahun * 12 + (p.bulan - 1) + jumlahBulan;
  return { tahun: Math.floor(indeks / 12), bulan: (indeks % 12) + 1 };
}

export function samaPeriode(a: Periode, b: Periode): boolean {
  return a.tahun === b.tahun && a.bulan === b.bulan;
}

/** Jatuh tempo pada periode tertentu. Hari dibatasi 1–28 agar ada di setiap bulan. */
export function jatuhTempoPeriode(p: Periode, hariJatuhTempo: number): Date {
  const hari = Math.min(Math.max(Math.trunc(hariJatuhTempo), 1), 28);
  return new Date(Date.UTC(p.tahun, p.bulan - 1, hari));
}

/**
 * Penghuni ditagih untuk suatu periode jika ia sudah masuk paling lambat pada jatuh tempo periode itu.
 * Contoh: masuk 15 Des, jatuh tempo tiap tanggal 15 → tagihan pertama periode Desember.
 * ASUMSI (TASKS.md §9 Q5 dan Q6): bulan pertama ditagih seperti bulan lain; DP tidak mengurangi tagihan.
 */
export function wajibDitagih(penghuni: { tanggalMasuk: Date; hariJatuhTempo: number }, p: Periode): boolean {
  return penghuni.tanggalMasuk.getTime() <= jatuhTempoPeriode(p, penghuni.hariJatuhTempo).getTime();
}

/** "2026-12" untuk URL dan form. */
export function kunciPeriode(p: Periode): string {
  return `${p.tahun}-${String(p.bulan).padStart(2, "0")}`;
}

/** Kebalikan kunciPeriode. null jika bukan "YYYY-MM" yang sah. */
export function uraiPeriode(nilai: unknown): Periode | null {
  if (typeof nilai !== "string") return null;
  const cocok = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(nilai);
  if (!cocok) return null;
  const tahun = Number(cocok[1]);
  if (tahun < 2000 || tahun > 2100) return null;
  return { tahun, bulan: Number(cocok[2]) };
}

/** "Desember 2026" */
export function labelPeriode(p: Periode): string {
  return `${NAMA_BULAN[p.bulan - 1]} ${p.tahun}`;
}

/** "Desember" */
export function namaBulan(bulan: number): string {
  return NAMA_BULAN[bulan - 1] ?? "";
}

/** Periode yang boleh diterbitkan tagihannya: bulan lalu, bulan ini, dan bulan depan. */
export function periodeBolehDiterbitkan(sekarang = new Date()): Periode[] {
  const ini = periodeBerjalan(sekarang);
  return [geserPeriode(ini, -1), ini, geserPeriode(ini, 1)];
}
