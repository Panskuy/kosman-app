const ZONA = "Asia/Jakarta";

const tanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: ZONA });
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

/** 9 Des 2026 */
export function formatTanggal(value: Date | string): string {
  return tanggal.format(new Date(value));
}

const tanggalPanjang = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: ZONA });

/** 9 Desember 2026 (untuk halaman detail) */
export function formatTanggalPanjang(value: Date | string): string {
  return tanggalPanjang.format(new Date(value));
}

const waktu = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: ZONA,
});

/** 9 Des 2026, 14.30 (WIB) */
export function formatWaktu(value: Date | string): string {
  return waktu.format(new Date(value));
}

const isoJakarta = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA });

/** Tanggal hari ini di WIB, format YYYY-MM-DD (nilai <input type="date">). */
export function tanggalHariIni(): string {
  return isoJakarta.format(new Date());
}

/** Kolom @db.Date (tersimpan jam 00:00 UTC) -> YYYY-MM-DD untuk <input type="date">. */
export function keInputTanggal(value: Date | string): string {
  return new Date(value).toISOString().slice(0, 10);
}

/** Rp1.500.000 */
export function formatRupiah(value: number): string {
  return rupiah.format(value).replace(/\s/g, "");
}
