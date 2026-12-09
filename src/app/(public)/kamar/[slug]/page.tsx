import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { GaleriFoto } from "@/components/shared/LihatFoto";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { gayaTautan } from "@/components/ui/tautan";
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
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/kamar" className={gayaTautan}>
          Kembali ke daftar kamar
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-3">
          {fotoUtama ? (
            <>
              <div className="relative aspect-4/3 overflow-hidden rounded-[14px] bg-foto">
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
                // Foto pertama sudah tampil besar di atas; tetap ikut di popup agar bisa digeser.
                <GaleriFoto
                  judul={`Foto kamar ${kamar.nomor}`}
                  foto={kamar.foto.map((url, i) => ({ url, alt: `Foto ${i + 1} kamar ${kamar.nomor}` }))}
                  mulai={1}
                  optimasi
                  sizes="(min-width: 1024px) 140px, 30vw"
                  className="grid grid-cols-3 gap-3 sm:grid-cols-4"
                />
              )}
            </>
          ) : (
            <div className="flex aspect-4/3 items-center justify-center rounded-[14px] bg-foto text-sm text-redup">
              Foto belum diunggah
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1>
                <PelatKamar nomor={kamar.nomor} ukuran="besar" />
              </h1>
              <StatusKamarBadge status={kamar.status} />
            </div>
            <p className="mt-3 text-base font-semibold">Kamar {TIPE_KAMAR_LABEL[kamar.tipe]}</p>
            <p className="mt-1">
              <span className="text-2xl font-bold tabular-nums">{formatRupiah(kamar.harga)}</span>
              <span className="text-redup"> / bulan</span>
            </p>
          </div>

          <div className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
            <p className="font-semibold">{KETERANGAN_STATUS[kamar.status]}</p>
            {/* TODO(WBS 1.4.1): tombol "Booking kamar ini" untuk kamar berstatus KOSONG. */}
            <p className="mt-1 text-redup">Pemesanan kamar secara online sedang disiapkan.</p>
          </div>

          {kamar.fasilitas.length > 0 && (
            <section>
              <h2 className="font-display text-xl">Fasilitas</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {kamar.fasilitas.map((f) => (
                  <li key={f} className="rounded-md bg-segmen px-[9px] py-[3px] text-sm">
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {kamar.deskripsi && (
            <section>
              <h2 className="font-display text-xl">Keterangan</h2>
              <p className="mt-2 whitespace-pre-line">{kamar.deskripsi}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
