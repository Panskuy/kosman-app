import Image from "next/image";
import Link from "next/link";

import { PelatKamar } from "@/components/ui/PelatKamar";
import { formatRupiah } from "@/lib/format";

import { cmKeMeter, formatLuas, TIPE_KAMAR_LABEL } from "../schemas/kamar-schema";
import type { KamarPublik } from "../server/kamar-queries";

const FASILITAS_TAMPIL = 3;

/**
 * Kartu kamar kosong di halaman publik (DESIGN.md §6.4), bentuk kartu produk:
 * seluruh kartu bisa diklik lewat tautan di judul yang direntangkan (after:inset-0),
 * jadi pembaca layar cukup mendengar "Kamar B012, Kamar Non-AC" sebagai nama tautan.
 */
export function KartuKamar({ kamar: k, tingkatJudul = "h2" }: { kamar: KamarPublik; tingkatJudul?: "h2" | "h3" }) {
  const Judul = tingkatJudul;
  const { panjangCm: p, lebarCm: l } = k;
  const sisa = k.fasilitas.length - FASILITAS_TAMPIL;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[14px] border border-garis bg-permukaan transition-colors duration-150 hover:border-garis-input has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand">
      <div className="relative aspect-4/3 bg-foto">
        {k.foto[0] ? (
          <Image
            src={k.foto[0]}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, 50vw"
            className="object-cover"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-sm text-redup">
            Foto belum diunggah
          </span>
        )}
        <PelatKamar nomor={k.nomor} className="absolute top-2 left-2 sm:top-3 sm:left-3" />
        {k.foto.length > 1 && (
          <span className="absolute right-2 bottom-2 rounded-[6px] sm:right-3 sm:bottom-3 bg-tinta/75 px-2 py-0.5 text-xs font-medium text-white">
            {k.foto.length} foto
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:gap-3 sm:p-4">
        <div className="flex flex-col gap-1">
          <Judul className="font-sans text-[15px] leading-[22px] font-semibold sm:text-base sm:leading-6">
            <Link href={`/kamar/${k.slug}`} className="outline-none after:absolute after:inset-0 group-hover:text-brand">
              <span className="sr-only">Kamar {k.nomor}, </span>
              Kamar {TIPE_KAMAR_LABEL[k.tipe]}
            </Link>
          </Judul>
          <p className="text-[13px] leading-[19px] text-redup sm:text-sm">
            {p && l ? (
              <>
                {cmKeMeter(p)} × {cmKeMeter(l)} m <span aria-hidden="true">·</span> {formatLuas(p, l)}
              </>
            ) : (
              "Ukuran belum diisi"
            )}
          </p>
        </div>

        {/* Kartu di HP selebar setengah layar: fasilitas cukup teks dua baris; chip mulai 640 px. */}
        {k.fasilitas.length > 0 && (
          <p className="line-clamp-2 text-[13px] leading-[19px] sm:hidden">{k.fasilitas.join(" · ")}</p>
        )}
        {k.fasilitas.length > 0 && (
          <ul aria-label="Fasilitas" className="hidden flex-wrap gap-1.5 sm:flex">
            {k.fasilitas.slice(0, FASILITAS_TAMPIL).map((f) => (
              <li key={f} className="rounded-[6px] bg-latar px-2 py-0.5 text-[13px] leading-[19px]">
                {f}
              </li>
            ))}
            {sisa > 0 && <li className="px-1 py-0.5 text-[13px] leading-[19px] text-redup">+{sisa} lainnya</li>}
          </ul>
        )}

        <p className="mt-auto border-t border-garis pt-3">
          <span className="text-lg font-bold tabular-nums sm:text-xl">{formatRupiah(k.harga)}</span>
          <span className="text-[13px] text-redup sm:text-sm"> / bulan</span>
        </p>
      </div>
    </article>
  );
}
