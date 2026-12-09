import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { ambilDaftarKamarPublik } from "@/features/kamar/server/kamar-queries";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = {
  title: "Daftar Kamar",
  description: "Kamar kos di Zanjabila Kos: harga, fasilitas, foto, dan ketersediaan.",
};

// Status kamar berubah sewaktu-waktu, jadi tidak di-cache saat build.
export const dynamic = "force-dynamic";

export default async function DaftarKamarPublikPage() {
  const kamar = await ambilDaftarKamarPublik();
  const kosong = kamar.filter((k) => k.status === "KOSONG").length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Kamar di Zanjabila Kos</h1>
        {kamar.length > 0 && (
          <p className="mt-2 text-neutral-600">
            {kosong > 0
              ? `${kosong} dari ${kamar.length} kamar sedang kosong.`
              : `Semua ${kamar.length} kamar sedang terisi atau sudah dibooking.`}
          </p>
        )}
      </div>

      {kamar.length === 0 ? (
        <p className="rounded-md border border-dashed border-neutral-300 bg-white px-4 py-6 text-neutral-600">
          Data kamar belum tersedia. Silakan kembali lagi nanti.
        </p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {kamar.map((k) => {
            const tersedia = k.status === "KOSONG";
            return (
              <li key={k.id}>
                <Link
                  href={`/kamar/${k.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <div className="relative aspect-4/3 bg-neutral-100">
                    {k.foto[0] ? (
                      <Image
                        src={k.foto[0]}
                        alt={`Kamar ${k.nomor}`}
                        fill
                        sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                        className={tersedia ? "object-cover" : "object-cover opacity-70"}
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                        Foto belum tersedia
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-semibold group-hover:underline group-hover:underline-offset-2">
                        Kamar {k.nomor}
                      </h2>
                      <StatusKamarBadge status={k.status} />
                    </div>
                    <p className="text-sm text-neutral-600">{TIPE_KAMAR_LABEL[k.tipe]}</p>
                    {k.fasilitas.length > 0 && (
                      <p className="line-clamp-2 text-sm text-neutral-600">{k.fasilitas.join(" · ")}</p>
                    )}
                    <p className="mt-auto pt-2">
                      <span className="text-lg font-semibold">{formatRupiah(k.harga)}</span>
                      <span className="text-sm text-neutral-600"> / bulan</span>
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
