/** Nomor halaman dari query string (?halaman=2). Nilai tidak sah dianggap halaman 1. */
export function uraiHalaman(nilai: unknown): number {
  const n = typeof nilai === "string" && /^\d{1,4}$/.test(nilai) ? Number(nilai) : 1;
  return n >= 1 ? n : 1;
}

/**
 * Hitung potongan halaman dari jumlah total. Halaman di luar jangkauan (mis. data berkurang
 * setelah tautan dibagikan) dipindah ke halaman terakhir, bukan menampilkan daftar kosong.
 */
export function potongHalaman(total: number, halaman: number, perHalaman: number) {
  const jumlahHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const aktif = Math.min(Math.max(1, halaman), jumlahHalaman);
  return { halaman: aktif, jumlahHalaman, skip: (aktif - 1) * perHalaman, take: perHalaman };
}
