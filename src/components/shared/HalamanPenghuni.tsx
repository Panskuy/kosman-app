import type { ReactNode } from "react";

import { TautanKembali } from "./TautanKembali";

type Props = {
  judul: string;
  keterangan?: ReactNode;
  kembali?: { href: string; label: string };
  /** Di kiri judul, mis. inisial nama. */
  awalan?: ReactNode;
  /** Di kanan judul, mis. pelat kamar atau tombol utama. */
  aksi?: ReactNode;
  /** Isi halaman. Elemen pertamanya menumpang di atas kepala, jadi sebaiknya berupa kartu. */
  children: ReactNode;
};

/** Kerangka halaman penghuni: kepala berwarna selebar layar, senada dengan halaman publik. */
export function HalamanPenghuni({ judul, keterangan, kembali, awalan, aksi, children }: Props) {
  return (
    <div className="flex flex-col">
      <header className="mx-[calc(50%-50vw)] -mt-6 bg-brand text-white">
        <div className="mx-auto max-w-3xl px-4 pt-5 pb-20">
          {kembali && <TautanKembali href={kembali.href}>{kembali.label}</TautanKembali>}
          <div className="dari-kiri">
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                {awalan}
                <div className="min-w-0">
                  <h1 className="text-[30px] leading-9 break-words sm:text-[36px] sm:leading-[42px]">{judul}</h1>
                  {keterangan && <div className="mt-1.5 text-[15px] leading-[22px]">{keterangan}</div>}
                </div>
              </div>
              {aksi}
            </div>
          </div>
        </div>
      </header>

      <div className="urut relative z-10 -mt-14 flex flex-col gap-6">{children}</div>
    </div>
  );
}
