import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/** Kertas tertempel: miring sedikit, lurus dan terangkat saat disorot. */
const kertas =
  "relative flex h-full flex-col gap-2 p-5 pt-8 text-tinta shadow-[4px_5px_0_rgba(42,28,18,0.3)] transition-[rotate,translate,scale] duration-300 ease-out hover:z-10 hover:-translate-y-2 hover:scale-105 hover:rotate-0";

/**
 * "Sudah tinggal di sini?" di landing page, berbentuk mading kos.
 * Gambar di tiap kertas hanya hiasan (tanpa angka atau data); isinya ada di judul dan teks.
 */
export function MadingPenghuni() {
  return (
    <section
      aria-labelledby="penghuni-judul"
      className="gulir rounded-[14px] border-[10px] border-brand-hover bg-brand p-5 text-white sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-lg">
          <h2 id="penghuni-judul" className="font-display text-[28px] leading-9">
            Sudah tinggal di sini?
          </h2>
          <p className="mt-2">Ini mading kos versi HP. Masuk dengan akun yang dibuatkan pemilik.</p>
        </div>
        <GantunganKunci />
      </div>

      <ul className="gulir-anak mt-10 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        <li>
          {/* Kwitansi dengan tepi bawah bergerigi. */}
          <div className={cn(kertas, "-rotate-3 bg-permukaan")}>
            <Paku />
            <div aria-hidden="true" className="mb-2 flex flex-col gap-2">
              <span className="border-b-2 border-dashed border-garis-input" />
              <span className="flex justify-between gap-4">
                <span className="h-2 w-1/2 rounded-full bg-garis" />
                <span className="h-2 w-1/4 rounded-full bg-garis" />
              </span>
              <span className="flex justify-between gap-4">
                <span className="h-2 w-1/3 rounded-full bg-garis" />
                <span className="h-2 w-1/4 rounded-full bg-garis" />
              </span>
              <span className="border-b-2 border-dashed border-garis-input" />
            </div>
            <Isi judul="Tagihan bulanan">Lihat tagihan, unggah bukti bayar, dan pantau verifikasinya.</Isi>
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-full h-3 bg-permukaan [clip-path:polygon(0_0,100%_0,95%_100%,90%_0,85%_100%,80%_0,75%_100%,70%_0,65%_100%,60%_0,55%_100%,50%_0,45%_100%,40%_0,35%_100%,30%_0,25%_100%,20%_0,15%_100%,10%_0,5%_100%)]"
            />
          </div>
        </li>

        <li className="lg:mt-6">
          {/* Sobekan kalender meja dengan satu tanggal dilingkari. */}
          <div className={cn(kertas, "rotate-2 bg-brand-soft")}>
            <div aria-hidden="true" className="absolute inset-x-6 -top-3 flex justify-between">
              <span className="h-6 w-2 rounded-full bg-kuningan" />
              <span className="h-6 w-2 rounded-full bg-kuningan" />
            </div>
            <div aria-hidden="true" className="mb-2 grid grid-cols-7 gap-1.5">
              {Array.from({ length: 21 }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "aspect-square rounded-[4px]",
                    i === 16 ? "bg-brand outline-2 outline-offset-2 outline-brand" : "bg-garis",
                  )}
                />
              ))}
            </div>
            <Isi judul="Pengingat jatuh tempo">Pengingat muncul di beranda menjelang tanggal bayar.</Isi>
          </div>
        </li>

        <li>
          {/* Catatan yang ditempel selotip. */}
          <div className={cn(kertas, "-rotate-2 bg-segmen")}>
            <span aria-hidden="true" className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-3 bg-kuningan/80" />
            <svg viewBox="0 0 48 48" aria-hidden="true" className="mb-1 size-14 text-brand">
              {/* Keran menetes: komplain paling khas anak kos. */}
              <path
                d="M8 14h20a8 8 0 0 1 8 8v4M18 14V8m-6 0h12M30 26h12"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M36 32c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8Z" fill="currentColor" />
            </svg>
            <Isi judul="Komplain">Laporkan kerusakan dengan foto, lalu ikuti status penanganannya.</Isi>
          </div>
        </li>

        <li className="lg:mt-6">
          {/* Selebaran dengan sudut terlipat. */}
          <div className={cn(kertas, "rotate-3 bg-permukaan")}>
            <Paku />
            <span aria-hidden="true" className="absolute right-0 bottom-0 size-7 rounded-tl-[10px] bg-garis" />
            <p aria-hidden="true" className="mb-1 border-y-4 border-double border-brand py-2 text-center font-display text-2xl text-brand">
              Info Kos
            </p>
            <Isi judul="Pengumuman">Kabar dari pengelola kos terkumpul di satu tempat.</Isi>
          </div>
        </li>
      </ul>
    </section>
  );
}

function Isi({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <>
      <h3 className="font-display text-xl">{judul}</h3>
      <p className="text-sm text-redup">{children}</p>
    </>
  );
}

function Paku() {
  return (
    <span
      aria-hidden="true"
      className="absolute -top-3 left-1/2 size-6 -translate-x-1/2 rounded-full border-4 border-kuningan-garis bg-kuningan shadow-[2px_3px_0_rgba(42,28,18,0.3)]"
    />
  );
}

/** Tautan masuk berbentuk kunci kamar dengan gantungan; berayun saat disorot. */
function GantunganKunci() {
  return (
    <Link
      href="/login"
      className="group flex origin-top flex-col items-center rounded-[10px] transition-transform duration-300 hover:rotate-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      <svg viewBox="0 0 64 40" aria-hidden="true" className="h-12 w-20 text-kuningan">
        <circle cx="32" cy="14" r="11" fill="none" stroke="currentColor" strokeWidth="4" />
        <path
          d="M41 20 58 34m-7-6 5-5m-1 11 5-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          className="origin-[41px_20px] transition-transform duration-300 group-hover:rotate-12"
        />
      </svg>
      <span className="mt-1 flex min-h-14 flex-col items-center gap-1 rounded-[14px] border-2 border-kuningan-garis bg-kuningan px-6 pt-2 pb-2.5 text-tinta">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-brand" />
        <span className="font-display text-lg leading-6">Masuk ke akun</span>
      </span>
    </Link>
  );
}
