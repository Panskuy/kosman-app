import Image from "next/image";
import Link from "next/link";

import { PelatKamar } from "@/components/ui/PelatKamar";
import { formatRupiah } from "@/lib/format";

import { cmKeMeter, TIPE_KAMAR_LABEL } from "../schemas/kamar-schema";
import type { KamarPublik } from "../server/kamar-queries";

/** Kamar kosong sebagai jendela lengkung (landing page). Seluruhnya satu tautan. */
export function JendelaKamar({ kamar: k }: { kamar: KamarPublik }) {
  return (
    <Link
      href={`/kamar/${k.slug}`}
      className="group flex w-full flex-col items-center gap-2 rounded-t-full text-center sm:gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <span className="relative block w-full transition-[translate] duration-300 group-hover:-translate-y-2">
        <span className="relative block aspect-3/4 overflow-hidden rounded-t-full border-4 border-brand bg-foto sm:border-8">
          {/* Kisi jendela: tampak bila foto belum ada. */}
          <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 bg-garis" />
          <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1.5 bg-garis" />
          {k.foto[0] && (
            <Image
              src={k.foto[0]}
              alt=""
              fill
              sizes="(min-width: 640px) 260px, 45vw"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
          )}
        </span>
        {/* Ambang jendela. */}
        <span aria-hidden="true" className="absolute -inset-x-1.5 -bottom-1.5 h-3 rounded-full bg-brand-hover sm:-inset-x-3 sm:-bottom-2 sm:h-4" />
        <PelatKamar nomor={k.nomor} ukuran="besar" className="absolute bottom-3 left-1/2 -translate-x-1/2 scale-75 sm:bottom-5 sm:scale-100" />
      </span>
      <span className="mt-2 font-display text-base sm:text-xl">Kamar {TIPE_KAMAR_LABEL[k.tipe]}</span>
      <span className="text-sm text-redup">
        {k.panjangCm && k.lebarCm && (
          <span className="block sm:inline">
            {cmKeMeter(k.panjangCm)} × {cmKeMeter(k.lebarCm)} m<span className="hidden sm:inline"> · </span>
          </span>
        )}
        <span className="text-base font-bold text-tinta tabular-nums sm:text-lg">{formatRupiah(k.harga)}</span> / bulan
      </span>
    </Link>
  );
}
