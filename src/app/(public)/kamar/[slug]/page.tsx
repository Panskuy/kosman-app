import type { StatusKamar } from "@prisma/client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { CaraMemesan } from "@/components/shared/CaraMemesan";
import { GaleriFoto } from "@/components/shared/LihatFoto";
import { buttonStyles } from "@/components/ui/Button";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { gayaTautan } from "@/components/ui/tautan";
import { env } from "@/config/env";
import { KartuKamar } from "@/features/kamar/components/KartuKamar";
import { LatarFoto } from "@/features/kamar/components/LatarFoto";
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
    // Di HP ada bar pesan yang menempel di bawah, jadi isi halaman diberi ruang.
    <div className={cn("flex flex-col gap-12", kosong && linkPesan && "pb-20 lg:pb-0")}>
      {/* Kepala berwarna, senada dengan daftar kamar. */}
      <div className="mx-[calc(50%-50vw)] -mt-6 bg-brand pt-4 pb-24 text-white sm:-mt-10 sm:pt-6">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-3 px-4">
          <nav aria-label="Jejak halaman">
            <ol className="flex flex-wrap items-center gap-x-2 text-sm">
              <li>
                <Link
                  href="/kamar"
                  className="inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Daftar kamar
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Kamar {kamar.nomor}</li>
            </ol>
          </nav>
          <div className="dari-kiri">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[36px] leading-[42px] sm:text-[48px] sm:leading-[54px]">Kamar {kamar.nomor}</h1>
              <StatusKamarBadge status={kamar.status} />
            </div>
            <p className="mt-2 text-lg">
              Kamar {tipe} di Zanjabila Kos, {formatRupiah(kamar.harga)} per bulan.
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-28">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-10 lg:gap-y-8">
          {/* Galeri */}
          <div className="flex flex-col gap-3 rounded-[20px] border border-garis bg-permukaan p-2 lg:col-start-1 lg:row-start-1">
            {fotoUtama ? (
              <>
                <div className="relative aspect-4/3 overflow-hidden rounded-[14px] bg-foto">
                  <LatarFoto />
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
              <div className="relative aspect-4/3 overflow-hidden rounded-[14px]">
                <LatarFoto keterangan="Foto belum diunggah" />
              </div>
            )}
          </div>

          {/* Ringkasan harga: di HP tepat di bawah foto, di layar lebar menempel di kanan saat digulir */}
          <aside
            aria-label={`Ringkasan kamar ${kamar.nomor}`}
            className="flex flex-col gap-5 rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6 lg:sticky lg:top-22 lg:col-start-2 lg:row-span-2 lg:row-start-1"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-redup">Sewa per bulan</p>
                <p className="text-[30px] leading-9 font-bold tabular-nums">{formatRupiah(kamar.harga)}</p>
              </div>
              <PelatKamar nomor={kamar.nomor} ukuran="besar" />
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
                <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {kamar.fasilitas.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 rounded-[14px] border border-garis bg-permukaan p-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ok-soft">
                        <Centang />
                      </span>
                      <span className="min-w-0 text-sm break-words">{f}</span>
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

      {kosong && <CaraMemesan />}

      {lainnya.length > 0 && (
        <section aria-labelledby="lainnya-judul" className={cn("flex flex-col gap-4 pt-10", !kosong && "border-t border-garis")}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="lainnya-judul" className="font-display text-xl">
              Kamar kosong lainnya
            </h2>
            <Link href="/kamar" className={gayaTautan}>
              Lihat semua kamar kosong
            </Link>
          </div>
          <ul className="urut flex flex-wrap gap-3 sm:gap-6">
            {lainnya.map((k) => (
              <li key={k.id} className="w-[calc(50%-6px)] sm:w-[340px]">
                <KartuKamar kamar={k} tingkatJudul="h3" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {kosong && linkPesan && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-garis bg-permukaan px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <p className="leading-tight">
            <span className="block text-lg font-bold tabular-nums">{formatRupiah(kamar.harga)}</span>
            <span className="text-[13px] text-redup">per bulan</span>
          </p>
          <a href={linkPesan} target="_blank" rel="noopener noreferrer" className={buttonStyles({ className: "rounded-full px-6" })}>
            Pesan kamar
          </a>
        </div>
      )}
    </div>
  );
}
