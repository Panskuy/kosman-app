import type { StatusKamar } from "@prisma/client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { GaleriFoto } from "@/components/shared/LihatFoto";
import { buttonStyles } from "@/components/ui/Button";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { gayaTautan } from "@/components/ui/tautan";
import { env } from "@/config/env";
import { KartuKamar } from "@/features/kamar/components/KartuKamar";
import { pesanWaKamar } from "@/features/kamar/pesan-wa";
import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { cmKeMeter, formatLuas, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { ambilKamarKosongLain, ambilKamarPublik } from "@/features/kamar/server/kamar-queries";
import { slugKamarSah } from "@/features/kamar/slug";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { linkWa } from "@/lib/whatsapp";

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

const KETERSEDIAAN: Record<StatusKamar, { judul: string; isi: string; gaya: string }> = {
  KOSONG: {
    judul: "Tersedia sekarang",
    isi: "Kamar ini sedang kosong dan siap ditempati.",
    gaya: "bg-ok-soft text-ok",
  },
  TERBOOKING: {
    judul: "Sudah dipesan",
    isi: "Kamar ini sudah dibooking calon penghuni lain.",
    gaya: "bg-warn-soft text-warn",
  },
  TERISI: { judul: "Sedang ditempati", isi: "Kamar ini sedang ditempati penghuni.", gaya: "bg-netral-soft text-netral" },
};

/** Tanda centang untuk daftar fasilitas: menandai "termasuk", bukan hiasan. */
function Centang() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-ok">
      <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function DetailKamarPublikPage({ params }: Props) {
  const { slug } = await params;
  // Alamat yang diketik dengan huruf besar (/kamar/A3) diarahkan ke bentuk bakunya.
  const kecil = slug.toLowerCase();
  if (kecil !== slug && slugKamarSah(kecil)) permanentRedirect(`/kamar/${kecil}`);

  const kamar = await cariKamar(slug);
  if (!kamar) notFound();
  const lainnya = await ambilKamarKosongLain(kamar);

  const [fotoUtama, ...fotoLain] = kamar.foto;
  const tipe = TIPE_KAMAR_LABEL[kamar.tipe];
  const { panjangCm: p, lebarCm: l } = kamar;
  const sedia = KETERSEDIAAN[kamar.status];
  const kosong = kamar.status === "KOSONG";
  const linkPesan = env.WA_PENGELOLA
    ? linkWa(env.WA_PENGELOLA, pesanWaKamar(kamar, new URL(`/kamar/${slug}`, env.BETTER_AUTH_URL).href))
    : null;

  const ringkasan = [
    { label: "Tipe", nilai: tipe },
    { label: "Ukuran", nilai: p && l ? `${cmKeMeter(p)} × ${cmKeMeter(l)} m` : "Belum diisi" },
    { label: "Luas", nilai: p && l ? formatLuas(p, l) : "Belum diisi" },
  ];

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-4">
        <nav aria-label="Jejak halaman">
          <ol className="flex flex-wrap items-center gap-x-2 text-sm">
            <li>
              <Link href="/kamar" className={gayaTautan}>
                Daftar kamar
              </Link>
            </li>
            <li aria-hidden="true" className="text-redup">
              /
            </li>
            <li aria-current="page" className="text-redup">
              Kamar {kamar.nomor}
            </li>
          </ol>
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-10 lg:gap-y-8">
          {/* Galeri */}
          <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-1">
            {fotoUtama ? (
              <>
                <div className="relative aspect-4/3 overflow-hidden rounded-[14px] bg-foto">
                  <Image
                    src={fotoUtama}
                    alt={`Foto kamar ${kamar.nomor}, 1 dari ${kamar.foto.length}`}
                    fill
                    priority
                    sizes="(min-width: 1024px) 640px, 100vw"
                    className="object-cover"
                  />
                </div>
                {fotoLain.length > 0 && (
                  // Foto pertama sudah tampil besar di atas; tetap ikut di popup agar bisa digeser.
                  <GaleriFoto
                    judul={`Foto kamar ${kamar.nomor}`}
                    foto={kamar.foto.map((url, i) => ({
                      url,
                      alt: `Foto kamar ${kamar.nomor}, ${i + 1} dari ${kamar.foto.length}`,
                    }))}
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

          {/* Ringkasan harga: di HP tepat di bawah foto, di layar lebar menempel di kanan saat digulir */}
          <aside
            aria-label={`Ringkasan kamar ${kamar.nomor}`}
            className="flex flex-col gap-5 rounded-[14px] border border-garis bg-permukaan p-4 sm:p-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1"
          >
            <div className="flex flex-wrap items-center gap-3">
              <h1>
                <PelatKamar nomor={kamar.nomor} ukuran="besar" />
              </h1>
              <StatusKamarBadge status={kamar.status} />
            </div>

            <div>
              <p className="text-lg font-semibold">Kamar {tipe}</p>
              <p className="mt-1">
                <span className="text-2xl font-bold tabular-nums">{formatRupiah(kamar.harga)}</span>
                <span className="text-redup"> / bulan</span>
              </p>
            </div>

            <dl className="grid grid-cols-3 divide-x divide-garis rounded-[10px] bg-latar">
              {ringkasan.map((r) => (
                <div key={r.label} className="flex flex-col gap-0.5 px-3 py-3">
                  <dt className="text-[13px] leading-[19px] text-redup">{r.label}</dt>
                  <dd className="text-sm font-semibold">{r.nilai}</dd>
                </div>
              ))}
            </dl>

            <div className={cn("rounded-[10px] px-4 py-3 text-sm", sedia.gaya)}>
              <p className="font-semibold">{sedia.judul}</p>
              <p>{sedia.isi}</p>
            </div>

            {linkPesan ? (
              <div className="flex flex-col gap-2 border-t border-garis pt-5">
                <a
                  href={linkPesan}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({
                    variant: kosong ? "primary" : "secondary",
                    className: "w-full",
                  })}
                >
                  {kosong ? "Pesan lewat WhatsApp" : "Tanya ketersediaan lewat WhatsApp"}
                </a>
                <p className="text-[13px] leading-[19px] text-redup">
                  {kosong
                    ? "Membuka WhatsApp dengan pesan berisi detail kamar ini. Lengkapi nama dan rencana mulai tinggal, lalu kirim ke pengelola."
                    : "Membuka WhatsApp dengan pesan berisi detail kamar ini, siap dikirim ke pengelola."}
                </p>
              </div>
            ) : (
              <p className="border-t border-garis pt-4 text-sm text-redup">
                Untuk memesan, hubungi pengelola Zanjabila Kos.
              </p>
            )}
          </aside>

          {/* Rincian */}
          <div className="flex flex-col gap-8 lg:col-start-1 lg:row-start-2">
            {kamar.fasilitas.length > 0 && (
              <section aria-labelledby="fasilitas-judul">
                <h2 id="fasilitas-judul" className="font-display text-xl">
                  Fasilitas kamar
                </h2>
                <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
                  {kamar.fasilitas.map((f) => (
                    <li key={f} className="flex items-center gap-3 border-b border-garis py-3">
                      <Centang />
                      {f}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {kamar.deskripsi && (
              <section aria-labelledby="keterangan-judul">
                <h2 id="keterangan-judul" className="font-display text-xl">
                  Tentang kamar ini
                </h2>
                <p className="mt-3 max-w-prose whitespace-pre-line">{kamar.deskripsi}</p>
              </section>
            )}
          </div>
        </div>
      </div>

      {lainnya.length > 0 && (
        <section aria-labelledby="lainnya-judul" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="lainnya-judul" className="font-display text-xl">
              Kamar kosong lainnya
            </h2>
            <Link href="/kamar" className={gayaTautan}>
              Lihat semua kamar kosong
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-4 lg:grid-cols-3">
            {lainnya.map((k) => (
              <li key={k.id}>
                <KartuKamar kamar={k} tingkatJudul="h3" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
