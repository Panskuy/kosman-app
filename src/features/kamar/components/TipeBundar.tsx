import type { TipeKamar } from "@prisma/client";
import Link from "next/link";

import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";

import { TIPE_KAMAR_LABEL } from "../schemas/kamar-schema";

export type RingkasanTipe = { tipe: TipeKamar; mulai: number; jumlah: number; kosong: number; fasilitas: string[] };

/** Perbandingan tipe kamar: lingkaran bergambar, harga di label gantung. Tanpa kotak. */
export function TipeBundar({ daftar }: { daftar: RingkasanTipe[] }) {
  return (
    <ul className="gulir-anak grid gap-8 md:grid-cols-2">
      {daftar.map((t, i) => (
        <li key={t.tipe} className={cn("flex md:justify-center", i % 2 === 1 && "md:mt-12")}>
          <Link
            href={`/kamar?tipe=${t.tipe}`}
            className="group flex w-full items-center gap-4 rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand md:max-w-sm md:flex-col md:rounded-[40px] md:text-center"
          >
            <span
              aria-hidden="true"
              className="relative flex size-24 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-brand p-1.5 transition-[scale] duration-300 group-hover:scale-105 md:size-52 md:p-3"
            >
              <span className={cn("flex size-full items-center justify-center rounded-full", t.tipe === "AC" ? "bg-brand" : "bg-kuningan")}>
                {t.tipe === "AC" ? <Salju /> : <Kipas />}
              </span>
              {/* Label harga gantung; di HP harganya ditulis di samping. */}
              <span className="hidden md:block absolute -right-8 bottom-2 rotate-6 bg-permukaan py-2 pr-4 pl-7 text-left shadow-[3px_4px_0_rgba(42,28,18,0.2)] transition-[rotate] duration-300 [clip-path:polygon(18px_0,100%_0,100%_100%,18px_100%,0_50%)] group-hover:-rotate-3">
                <span className="block text-xs text-redup">Mulai</span>
                <span className="block font-bold text-tinta tabular-nums">{formatRupiah(t.mulai)}</span>
              </span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-none md:items-center md:gap-4">
              <span className="font-display text-[22px] leading-7 md:text-[30px] md:leading-9">Kamar {TIPE_KAMAR_LABEL[t.tipe]}</span>
              <span className="sr-only">
                mulai {formatRupiah(t.mulai)} per bulan,
              </span>
              <span aria-hidden="true" className="font-bold tabular-nums md:hidden">
                Mulai {formatRupiah(t.mulai)}
              </span>
              <span className="text-sm text-redup md:text-base">
                {t.kosong} kosong dari {t.jumlah} kamar, harga per bulan.
                <br />
                {t.fasilitas.length > 0 ? t.fasilitas.join(" · ") : "Fasilitas berbeda tiap kamar."}
              </span>
              <span className="font-semibold text-brand underline-offset-4 group-hover:underline">
                {t.kosong > 0 ? "Lihat yang kosong" : "Lihat daftar kamar"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Salju() {
  return (
    <svg viewBox="0 0 64 64" className="size-12 text-brand-soft md:size-24 transition-[rotate] duration-700 group-hover:rotate-180">
      <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" fill="none">
        {[0, 60, 120, 180, 240, 300].map((r) => (
          <path key={r} d="M32 32V6m0 8-6-5m6 5 6-5" transform={`rotate(${r} 32 32)`} />
        ))}
      </g>
    </svg>
  );
}

function Kipas() {
  return (
    <svg viewBox="0 0 64 64" className="size-12 text-brand md:size-24 transition-[rotate] duration-700 ease-out group-hover:rotate-[360deg]">
      {[0, 120, 240].map((r) => (
        <path key={r} d="M32 30C20 24 20 6 32 6s12 18 0 24Z" fill="currentColor" transform={`rotate(${r} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="6" className="fill-tinta" />
    </svg>
  );
}
