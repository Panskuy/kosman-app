import type { TipeKamar } from "@prisma/client";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { FilterSegmen } from "@/components/ui/FilterSegmen";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { gayaTautanKalimat } from "@/components/ui/tautan";
import { urutkanNomor } from "@/features/dashboard/rekap";
import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { TIPE_KAMAR, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { ambilDaftarKamarPublik } from "@/features/kamar/server/kamar-queries";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = {
  title: "Daftar Kamar",
  description: "Kamar kos di Zanjabila Kos: harga, fasilitas, foto, dan ketersediaan.",
};

// Status kamar berubah sewaktu-waktu, jadi tidak di-cache saat build.
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ tipe?: string | string[] }> };

function bacaTipe(nilai: unknown): TipeKamar | undefined {
  return TIPE_KAMAR.find((t) => t === nilai);
}

function daftarNomor(kamar: { nomor: string }[]) {
  return urutkanNomor(kamar)
    .map((k) => k.nomor)
    .join(", ");
}

export default async function DaftarKamarPublikPage({ searchParams }: Props) {
  const tipe = bacaTipe((await searchParams).tipe);
  const semua = await ambilDaftarKamarPublik();

  // DESIGN.md §6.4: hanya kamar kosong yang jadi kartu; yang lain cukup disebut nomornya.
  const kosong = semua.filter((k) => k.status === "KOSONG");
  const tampil = tipe ? kosong.filter((k) => k.tipe === tipe) : kosong;
  const dipesan = semua.filter((k) => k.status === "TERBOOKING");
  const terisi = semua.filter((k) => k.status === "TERISI");

  const opsi = [
    { label: "Semua tipe", href: "/kamar", aktif: !tipe },
    ...TIPE_KAMAR.map((t) => ({ label: TIPE_KAMAR_LABEL[t], href: `/kamar?tipe=${t}`, aktif: tipe === t })),
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-[30px] leading-9">
            {semua.length === 0
              ? "Kamar di Zanjabila Kos"
              : kosong.length > 0
                ? `${kosong.length} kamar masih kosong`
                : "Semua kamar sedang terisi"}
          </h1>
          {semua.length > 0 && (
            <p className="mt-1 text-redup">
              {kosong.length > 0
                ? "Pilih kamar untuk melihat foto, fasilitas, dan harganya."
                : "Cek lagi halaman ini nanti untuk kamar yang baru kosong."}
            </p>
          )}
        </div>
        {kosong.length > 0 && <FilterSegmen label="Saring tipe kamar" opsi={opsi} />}
      </div>

      {semua.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Data kamar belum tersedia. Silakan kembali lagi nanti.
        </p>
      ) : kosong.length > 0 && tampil.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Tidak ada kamar {tipe && TIPE_KAMAR_LABEL[tipe]} yang kosong.{" "}
          <Link href="/kamar" className={gayaTautanKalimat}>
            Tampilkan semua tipe
          </Link>
        </p>
      ) : (
        tampil.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tampil.map((k) => (
              <li key={k.id} className="flex flex-col overflow-hidden rounded-[14px] border border-garis bg-permukaan">
                <div className="relative h-[180px] bg-foto">
                  {k.foto[0] ? (
                    <Image
                      src={k.foto[0]}
                      alt={`Foto kamar ${k.nomor}`}
                      fill
                      sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-sm text-redup">
                      Foto belum diunggah
                    </span>
                  )}
                  <PelatKamar nomor={k.nomor} className="absolute top-3 left-3" />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-semibold">Kamar {TIPE_KAMAR_LABEL[k.tipe]}</h2>
                    <StatusKamarBadge status={k.status} />
                  </div>
                  <p>
                    <span className="text-xl font-bold tabular-nums">{formatRupiah(k.harga)}</span>
                    <span className="text-redup"> / bulan</span>
                  </p>
                  {k.fasilitas.length > 0 && (
                    <p className="line-clamp-2 text-[13px] leading-[19px] text-redup">{k.fasilitas.join(" · ")}</p>
                  )}
                  <Link href={`/kamar/${k.slug}`} className={buttonStyles({ className: "mt-auto w-full" })}>
                    Lihat kamar {k.nomor}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )
      )}

      {(dipesan.length > 0 || terisi.length > 0) && (
        <section aria-labelledby="kamar-lainnya" className="flex flex-col gap-2">
          <h2 id="kamar-lainnya" className="font-display text-xl">
            Kamar lainnya
          </h2>
          {dipesan.length > 0 && <p className="text-redup">Sudah dipesan: {daftarNomor(dipesan)}</p>}
          {terisi.length > 0 && <p className="text-redup">Sedang ditempati: {daftarNomor(terisi)}</p>}
        </section>
      )}
    </div>
  );
}
