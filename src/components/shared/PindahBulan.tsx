import Link from "next/link";

const tombol =
  "inline-flex min-h-11 items-center gap-1.5 px-4 text-sm font-semibold text-tinta transition-colors duration-150 hover:bg-segmen hover:text-brand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

function Arah({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-brand">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

type Bulan = { href: string; label: string };

/** Pindah ke bulan sebelum dan sesudahnya, sebagai satu tombol berbelah dua. */
export function PindahBulan({ sebelum, sesudah }: { sebelum: Bulan; sesudah: Bulan }) {
  return (
    <nav
      aria-label="Pilih bulan"
      className="flex divide-x divide-garis overflow-hidden rounded-full border border-garis bg-permukaan"
    >
      <Link href={sebelum.href} className={tombol}>
        <Arah d="M10 3.5 5.500 8l4.500 4.500" />
        <span className="sr-only">Bulan sebelumnya: </span>
        {sebelum.label}
      </Link>
      <Link href={sesudah.href} className={tombol}>
        <span className="sr-only">Bulan berikutnya: </span>
        {sesudah.label}
        <Arah d="M6 3.5 10.500 8 6 12.500" />
      </Link>
    </nav>
  );
}
