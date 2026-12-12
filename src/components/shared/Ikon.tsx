import { cn } from "@/lib/cn";

/** Ikon garis halaman penghuni dan panel admin. Selalu hiasan: maknanya ada di teks di sebelahnya. */
const GAMBAR = {
  orang: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20c1-4 4-6 8-6s7 2 8 6",
  dua: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c.6-3.6 3-5.5 6-5.5s5.4 1.900 6 5.5M16 4.5a3.3 3.3 0 0 1 0 6.3M18 15c1.700.8 2.700 2.500 3 5",
  telepon: "M6 3h3l1.500 4.500-2 1.500a12 12 0 0 0 6.500 6.500l1.500-2L21 15v3a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3Z",
  pintu: "M5 21V9a7 7 0 0 1 14 0v12M3 21h18M15 13h.010",
  ukuran: "M4 4h16v16H4zM8 4v4M12 4v3M16 4v4M4 8h4M4 12h3M4 16h4",
  uang: "M3 6h18v12H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM6.500 12h.010M17.500 12h.010",
  tanggal: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  kunci: "M8 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM11.500 12.500 20 21M16 17l3-3",
  masuk: "M4 13 7 4h10l3 9v7H4zM4 13h5a3 3 0 0 0 6 0h5",
  alat: "M14.500 6.500a4.500 4.500 0 0 0-6 5.500L3 17.500 6.500 21l5.500-5.500a4.500 4.500 0 0 0 5.500-6L14.500 12.500 11.500 9.500Z",
  centang: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.500l2.800 2.800L16 9.500",
  petak: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  toa: "M4 10v4h3l8 4V6l-8 4H4ZM18 9c1.300 1.500 1.300 4.500 0 6M8 14l1.500 5h2",
  dokumen: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  tukar: "M4 8h13l-3.500-3.500M20 16H7l3.500 3.500",
  tambah: "M12 5v14M5 12h14",
  kurang: "M5 12h14",
} as const;

export type NamaIkon = keyof typeof GAMBAR;

/** Gambar ikonnya saja, mengikuti warna teks. */
export function Gambar({ nama, className }: { nama: NamaIkon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-5 shrink-0", className)}>
      <path d={GAMBAR[nama]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Ikon di dalam bulatan. */
export function Ikon({ nama, className }: { nama: NamaIkon; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", className ?? "bg-brand-soft text-brand")}
    >
      <Gambar nama={nama} />
    </span>
  );
}
