/**
 * Tombol varian "Tautan" (DESIGN.md §6.1): teks brand 600 tanpa latar, setinggi 44 px agar mudah disentuh.
 * Dipakai untuk "Kembali ke ...", "Lihat semua", dan tautan aksi ringan lain.
 */
export const gayaTautan =
  "inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** Tautan di tengah kalimat: tetap bergaris bawah agar terlihat bisa diklik. */
export const gayaTautanKalimat =
  "font-semibold text-brand underline underline-offset-2 hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
