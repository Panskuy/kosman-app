import type { ReactNode } from "react";

import { NamaKos } from "@/components/layout/NamaKos";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { cn } from "@/lib/cn";

type Props = {
  /** Kode status HTTP, tampil di pelat pintu. */
  kode: string;
  judul: string;
  pesan: string;
  terkunci?: boolean;
  /** Tombol atau tautan lanjutan. */
  children: ReactNode;
};

/** Halaman penuh bergambar pintu kamar, dipakai untuk 403 dan 404. */
export function HalamanPintu({ kode, judul, pesan, terkunci = false, children }: Props) {
  return (
    <main className="urut flex min-h-dvh flex-col items-center justify-center px-4 py-10 text-center">
      <NamaKos />

      {/* Hanya gambar; pesannya ada di judul. */}
      <div aria-hidden="true" className="mt-8 w-full max-w-[280px]">
        <div className="mx-auto w-44 rounded-t-[14px] border border-b-0 border-garis-input bg-segmen p-2 pb-0">
          {/* Di balik daun pintu: ruang gelap, terlihat saat pintu 404 terbuka. */}
          <div className="rounded-t-[10px] bg-tinta">
            <div
              className={cn(
                "flex h-64 origin-left flex-col items-center rounded-t-[10px] border border-b-0 border-kuningan-garis bg-brand px-4 pt-5",
                !terkunci && "pintu-terbuka",
              )}
            >
              <PelatKamar nomor={kode} ukuran="besar" />
              <div className="mt-5 h-16 w-full rounded-[6px] border border-brand-soft/25" />
              {terkunci ? (
                <Gembok />
              ) : (
                <div className="mt-3 size-3.5 self-end rounded-full border border-kuningan-garis bg-kuningan" />
              )}
              <div className="mt-3 h-16 w-full rounded-[6px] border border-brand-soft/25" />
            </div>
          </div>
        </div>
        <div className="h-px bg-garis-input" />
      </div>

      <h1 className="mt-8 text-[30px] leading-9">{judul}</h1>
      <p className="mt-3 max-w-sm text-[15px] leading-[22px] text-redup">{pesan}</p>

      <div className="mt-6 flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:justify-center">
        {children}
      </div>
    </main>
  );
}

function Gembok() {
  return (
    <div className="gembok-goyang mt-2 flex flex-col items-center self-end">
      <div className="h-3 w-5 rounded-t-full border-[3px] border-b-0 border-kuningan" />
      <div className="flex h-6 w-8 items-center justify-center rounded-[6px] border border-kuningan-garis bg-kuningan">
        <div className="h-2.5 w-1 rounded-full bg-tinta" />
      </div>
    </div>
  );
}
