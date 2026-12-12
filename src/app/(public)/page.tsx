import type { Metadata } from "next";
import Link from "next/link";

import { CaraMemesan } from "@/components/shared/CaraMemesan";
import { MadingPenghuni } from "@/components/shared/MadingPenghuni";
import { Panah } from "@/components/shared/Panah";
import { PetaLokasi } from "@/components/shared/PetaLokasi";
import { TanyaJawab } from "@/components/shared/TanyaJawab";
import { buttonStyles } from "@/components/ui/Button";
import { env } from "@/config/env";
import { JendelaKamar } from "@/features/kamar/components/JendelaKamar";
import { PapanKamar } from "@/features/kamar/components/PapanKamar";
import { TigaPintu } from "@/features/kamar/components/TigaPintu";
import { TipeBundar } from "@/features/kamar/components/TipeBundar";
import { TIPE_KAMAR } from "@/features/kamar/schemas/kamar-schema";
import { ambilKamarKosongPublik, ambilPapanKamar } from "@/features/kamar/server/kamar-queries";
import { formatRupiah } from "@/lib/format";
import { linkWa } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: { absolute: "Zanjabila Kos · Kamar kos dan ketersediaannya" },
  description: "Lihat kamar kosong, harga, fasilitas, dan foto di Zanjabila Kos, lalu pesan lewat WhatsApp.",
};

// Status kamar berubah sewaktu-waktu, jadi tidak di-cache saat build.
export const dynamic = "force-dynamic";

const JUMLAH_KARTU = 3;

export default async function LandingPage() {
  const [{ kamar }, semua] = await Promise.all([
    ambilKamarKosongPublik({ urutan: "harga-naik", halaman: 1 }),
    ambilPapanKamar(),
  ]);
  const termurah = kamar[0];
  const kosong = semua.filter((k) => k.status === "KOSONG").length;
  const [kiri, kanan] = semua.filter((k) => k.status !== "KOSONG");
  // Ringkasan per tipe dari data kamar; fasilitas yang ditulis hanya yang dimiliki semua kamar tipe itu.
  const perTipe = TIPE_KAMAR.flatMap((tipe) => {
    const milik = semua.filter((k) => k.tipe === tipe);
    if (milik.length === 0) return [];
    const tersedia = milik.filter((k) => k.status === "KOSONG");
    return [
      {
        tipe,
        mulai: Math.min(...(tersedia.length > 0 ? tersedia : milik).map((k) => k.harga)),
        jumlah: milik.length,
        kosong: tersedia.length,
        fasilitas: milik[0].fasilitas.filter((f) => milik.every((k) => k.fasilitas.includes(f))),
      },
    ];
  });
  const tampil = kamar.slice(0, JUMLAH_KARTU);
  const linkTanya = env.WA_PENGELOLA
    ? linkWa(env.WA_PENGELOLA, "Halo, saya mau tanya soal kamar di Zanjabila Kos.")
    : null;

  return (
    <div className="latar-kos flex flex-col gap-16 sm:gap-24">
      <section className="mx-[calc(50%-50vw)] -mt-6 overflow-hidden rounded-b-[50%_48px] bg-brand text-white sm:-mt-10 sm:rounded-b-[50%_80px]">
        <div className="mx-auto grid max-w-[1120px] items-end gap-10 px-4 pt-10 pb-10 sm:pt-16 sm:pb-16 lg:grid-cols-[1.1fr_1fr]">
        <div className="dari-kiri flex flex-col items-start gap-5 lg:pb-14">
          <h1 className="text-[40px] leading-[46px] sm:text-[56px] sm:leading-[62px]">
            Cari kamar, lihat isinya, langsung tanya
          </h1>
          <p className="max-w-md text-lg">
            {kosong > 0
              ? `Saat ini ${kosong} kamar di Zanjabila Kos masih kosong${
                  termurah ? `, mulai ${formatRupiah(termurah.harga)} per bulan` : ""
                }.`
              : "Semua kamar di Zanjabila Kos sedang terisi. Cek lagi halaman ini nanti."}
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/kamar"
              className={buttonStyles({
                variant: "secondary",
                className: "h-12 border-transparent px-6 text-brand focus-visible:outline-white",
              })}
            >
              {kosong > 0 ? "Lihat kamar kosong" : "Lihat daftar kamar"}
            </Link>
            {linkTanya && (
              <a
                href={linkTanya}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center rounded-[10px] border border-white px-6 text-[15px] font-semibold transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Tanya lewat WhatsApp
              </a>
            )}
          </div>
        </div>

        <TigaPintu kiri={kiri?.nomor} tengah={termurah?.nomor} kanan={kanan?.nomor} />
        </div>
      </section>

      {semua.length > 0 && (
        <section aria-labelledby="papan-judul" className="gulir flex flex-col gap-5">
          <div className="text-center">
            <h2 id="papan-judul" className="font-display text-[28px] leading-9">
              Papan kamar hari ini
            </h2>
            <p className="mt-1 text-redup">
              {kosong} kosong dari {semua.length} kamar. Ketuk kamar yang kosong untuk melihat isinya.
            </p>
          </div>
          <div className="border-b-8 border-brand-hover pt-2">
            <PapanKamar kamar={semua} />
          </div>
        </section>
      )}

      {perTipe.length > 0 && (
        <section aria-labelledby="tipe-judul" className="pita gulir flex flex-col gap-8">
          <h2 id="tipe-judul" className="text-center font-display text-[28px] leading-9">
            Pilih tipe kamar
          </h2>
          <TipeBundar daftar={perTipe} />
        </section>
      )}

      {tampil.length > 0 && (
        <section aria-labelledby="kosong-judul" className="gulir flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="kosong-judul" className="font-display text-[28px] leading-9">
              Siap ditempati
            </h2>
            <Link
              href="/kamar"
              className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand"
            >
              Lihat semua kamar
              <Panah />
            </Link>
          </div>
          <ul className="gulir-anak flex flex-wrap justify-center gap-x-5 gap-y-7 pb-2 sm:gap-10">
            {tampil.map((k) => (
              <li key={k.id} className="w-[calc(50%-10px)] max-w-[260px] sm:w-full">
                <JendelaKamar kamar={k} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <CaraMemesan />

      <TanyaJawab linkTanya={linkTanya} />

      <PetaLokasi alamat={env.ALAMAT_KOS} />

      <MadingPenghuni />

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-garis pt-6 text-sm text-redup">
        <p>Zanjabila Kos</p>
        {linkTanya && (
          <a
            href={linkTanya}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-2 hover:underline"
          >
            Hubungi pengelola lewat WhatsApp
          </a>
        )}
      </footer>
    </div>
  );
}
