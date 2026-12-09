import type { TipeKamar } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterSegmen } from "@/components/ui/FilterSegmen";
import { Paginasi } from "@/components/ui/Paginasi";
import { gayaTautanKalimat } from "@/components/ui/tautan";
import { urutkanNomor } from "@/features/dashboard/rekap";
import { KartuKamar } from "@/features/kamar/components/KartuKamar";
import { PilihUrutanKamar } from "@/features/kamar/components/PilihUrutanKamar";
import { TIPE_KAMAR, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import {
  ambilKamarKosongPublik,
  ambilRingkasanKamarPublik,
  PER_HALAMAN_KAMAR_PUBLIK,
  URUTAN_KAMAR_PUBLIK,
  type UrutanKamarPublik,
} from "@/features/kamar/server/kamar-queries";
import { uraiHalaman } from "@/lib/halaman";

export const metadata: Metadata = {
  title: "Daftar Kamar",
  description: "Kamar kos di Zanjabila Kos: harga, fasilitas, foto, dan ketersediaan.",
};

// Status kamar berubah sewaktu-waktu, jadi tidak di-cache saat build.
export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ tipe?: string | string[]; urutan?: string | string[]; halaman?: string | string[] }>;
};

function bacaTipe(nilai: unknown): TipeKamar | undefined {
  return TIPE_KAMAR.find((t) => t === nilai);
}

function bacaUrutan(nilai: unknown): UrutanKamarPublik {
  return URUTAN_KAMAR_PUBLIK.find((u) => u === nilai) ?? "nomor";
}

/** Alamat daftar kamar dengan filter yang sedang aktif; parameter bawaan tidak ditulis. */
function hrefDaftar(p: { tipe?: TipeKamar; urutan: UrutanKamarPublik; halaman?: number }) {
  const sp = new URLSearchParams({
    ...(p.tipe && { tipe: p.tipe }),
    ...(p.urutan !== "nomor" && { urutan: p.urutan }),
    ...(p.halaman && p.halaman > 1 && { halaman: String(p.halaman) }),
  }).toString();
  return sp ? `/kamar?${sp}` : "/kamar";
}

function daftarNomor(nomor: string[]) {
  return urutkanNomor(nomor.map((n) => ({ nomor: n })))
    .map((k) => k.nomor)
    .join(", ");
}

export default async function DaftarKamarPublikPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tipe = bacaTipe(sp.tipe);
  const urutan = bacaUrutan(sp.urutan);

  // DESIGN.md §6.4: hanya kamar kosong yang jadi kartu; yang lain cukup disebut nomornya.
  const [{ kamar: tampil, total, halaman, jumlahHalaman }, { kosong: jumlahKosong, dipesan, terisi }] = await Promise.all([
    ambilKamarKosongPublik({ tipe, urutan, halaman: uraiHalaman(sp.halaman) }),
    ambilRingkasanKamarPublik(),
  ]);
  const jumlahSemua = jumlahKosong + dipesan.length + terisi.length;

  const opsi = [
    { label: "Semua tipe", href: hrefDaftar({ urutan }), aktif: !tipe },
    ...TIPE_KAMAR.map((t) => ({ label: TIPE_KAMAR_LABEL[t], href: hrefDaftar({ tipe: t, urutan }), aktif: tipe === t })),
  ];
  const awal = (halaman - 1) * PER_HALAMAN_KAMAR_PUBLIK + 1;
  const akhir = awal + tampil.length - 1;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-[30px] leading-9">
            {jumlahSemua === 0
              ? "Kamar di Zanjabila Kos"
              : jumlahKosong > 0
                ? `${jumlahKosong} kamar masih kosong`
                : "Semua kamar sedang terisi"}
          </h1>
          {jumlahSemua > 0 && (
            <p className="mt-1 text-redup">
              {jumlahKosong > 0
                ? "Pilih kamar untuk melihat foto, fasilitas, dan harganya."
                : "Cek lagi halaman ini nanti untuk kamar yang baru kosong."}
            </p>
          )}
        </div>
      </div>

      {jumlahKosong > 0 && (
        <div className="flex flex-col gap-3 border-b border-garis pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterSegmen label="Saring tipe kamar" opsi={opsi} />
            <PilihUrutanKamar urutan={urutan} tipe={tipe} />
          </div>
          {tampil.length > 0 && (
            <p className="text-sm text-redup" aria-live="polite">
              {total <= tampil.length
                ? `${total} kamar${tipe ? ` ${TIPE_KAMAR_LABEL[tipe]}` : ""}`
                : `Menampilkan ${awal} sampai ${akhir} dari ${total} kamar${tipe ? ` ${TIPE_KAMAR_LABEL[tipe]}` : ""}`}
            </p>
          )}
        </div>
      )}

      {jumlahSemua === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Data kamar belum tersedia. Silakan kembali lagi nanti.
        </p>
      ) : jumlahKosong > 0 && tampil.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Tidak ada kamar {tipe && TIPE_KAMAR_LABEL[tipe]} yang kosong.{" "}
          <Link href={hrefDaftar({ urutan })} className={gayaTautanKalimat}>
            Tampilkan semua tipe
          </Link>
        </p>
      ) : (
        tampil.length > 0 && (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4 sm:gap-y-5 lg:grid-cols-3">
            {tampil.map((k) => (
              <li key={k.id}>
                <KartuKamar kamar={k} />
              </li>
            ))}
          </ul>
        )
      )}

      <Paginasi
        label="Halaman daftar kamar"
        halaman={halaman}
        jumlahHalaman={jumlahHalaman}
        href={(n) => hrefDaftar({ tipe, urutan, halaman: n })}
      />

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
