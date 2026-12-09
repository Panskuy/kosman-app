import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { ambilKamarPublik } from "@/features/kamar/server/kamar-queries";
import { slugKamarSah } from "@/features/kamar/slug";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

/** Parameter yang bukan bentuk slug tidak perlu sampai ke database. */
function cariKamar(slug: string) {
  return slugKamarSah(slug) ? ambilKamarPublik(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kamar = await cariKamar((await params).slug);
  if (!kamar) return { title: "Kamar tidak ditemukan" };
  return {
    title: `Kamar ${kamar.nomor}`,
    description: `Kamar ${kamar.nomor} (${TIPE_KAMAR_LABEL[kamar.tipe]}) di Zanjabila Kos, ${formatRupiah(kamar.harga)} per bulan.`,
  };
}

const KETERANGAN_STATUS = {
  KOSONG: "Kamar ini sedang kosong.",
  TERBOOKING: "Kamar ini sudah dibooking calon penghuni lain.",
  TERISI: "Kamar ini sedang ditempati.",
} as const;

export default async function DetailKamarPublikPage({ params }: Props) {
  const { slug } = await params;
  // Alamat yang diketik dengan huruf besar (/kamar/A3) diarahkan ke bentuk bakunya.
  const kecil = slug.toLowerCase();
  if (kecil !== slug && slugKamarSah(kecil)) permanentRedirect(`/kamar/${kecil}`);

  const kamar = await cariKamar(slug);
  if (!kamar) notFound();

  const [fotoUtama, ...fotoLain] = kamar.foto;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/kamar" className="text-sm text-neutral-600 hover:text-neutral-900">
        ← Semua kamar
      </Link>

      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-3">
          {fotoUtama ? (
            <>
              <div className="relative aspect-4/3 overflow-hidden rounded-lg bg-neutral-100">
                <Image
                  src={fotoUtama}
                  alt={`Foto 1 kamar ${kamar.nomor}`}
                  fill
                  priority
                  sizes="(min-width: 1024px) 600px, 100vw"
                  className="object-cover"
                />
              </div>
              {fotoLain.length > 0 && (
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {fotoLain.map((url, i) => (
                    <li key={url} className="relative aspect-4/3 overflow-hidden rounded-md bg-neutral-100">
                      <a href={url} target="_blank" rel="noopener" className="block h-full">
                        <Image
                          src={url}
                          alt={`Foto ${i + 2} kamar ${kamar.nomor}`}
                          fill
                          sizes="(min-width: 1024px) 140px, 30vw"
                          className="object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="flex aspect-4/3 items-center justify-center rounded-lg bg-neutral-100 text-sm text-neutral-500">
              Foto kamar belum tersedia
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Kamar {kamar.nomor}</h1>
              <StatusKamarBadge status={kamar.status} className="text-sm" />
            </div>
            <p className="mt-1 text-neutral-600">{TIPE_KAMAR_LABEL[kamar.tipe]}</p>
            <p className="mt-4">
              <span className="text-2xl font-semibold">{formatRupiah(kamar.harga)}</span>
              <span className="text-neutral-600"> / bulan</span>
            </p>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm">
            <p className="font-medium">{KETERANGAN_STATUS[kamar.status]}</p>
            {/* TODO(WBS 1.4.1): tombol "Booking kamar ini" untuk kamar berstatus KOSONG. */}
            <p className="mt-1 text-neutral-600">Pemesanan kamar secara online sedang disiapkan.</p>
          </div>

          {kamar.fasilitas.length > 0 && (
            <section>
              <h2 className="font-semibold">Fasilitas</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-neutral-700">
                {kamar.fasilitas.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </section>
          )}

          {kamar.deskripsi && (
            <section>
              <h2 className="font-semibold">Keterangan</h2>
              <p className="mt-2 whitespace-pre-line text-neutral-700">{kamar.deskripsi}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
