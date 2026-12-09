import Link from "next/link";

import { gayaTautan } from "./tautan";

/**
 * Navigasi halaman berbasis tautan (?halaman=n), jadi bisa dibagikan dan tombol Kembali browser bekerja.
 * Tidak tampil jika hanya ada satu halaman.
 */
export function Paginasi({
  label,
  halaman,
  jumlahHalaman,
  href,
}: {
  label: string;
  halaman: number;
  jumlahHalaman: number;
  href: (halaman: number) => string;
}) {
  if (jumlahHalaman <= 1) return null;

  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-x-6 gap-y-1">
      {halaman > 1 && (
        <Link href={href(halaman - 1)} className={gayaTautan}>
          Halaman sebelumnya
        </Link>
      )}
      <span className="text-sm text-redup">
        Halaman {halaman} dari {jumlahHalaman}
      </span>
      {halaman < jumlahHalaman && (
        <Link href={href(halaman + 1)} className={gayaTautan}>
          Halaman berikutnya
        </Link>
      )}
    </nav>
  );
}
