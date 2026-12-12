import type { TipeKamar } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";

import { env } from "@/config/env";
import { FilterSegmen } from "@/components/ui/FilterSegmen";
import { Paginasi } from "@/components/ui/Paginasi";
import { gayaTautanKalimat } from "@/components/ui/tautan";
import { buttonStyles } from "@/components/ui/Button";
import { urutkanNomor } from "@/features/dashboard/rekap";
import { KartuKamar } from "@/features/kamar/components/KartuKamar";
import { PapanKamar } from "@/features/kamar/components/PapanKamar";
import { PilihUrutanKamar } from "@/features/kamar/components/PilihUrutanKamar";
import { TIPE_KAMAR, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import {
  ambilKamarKosongPublik,
  ambilRingkasanKamarPublik,
  PER_HALAMAN_KAMAR_PUBLIK,
  URUTAN_KAMAR_PUBLIK,
  type UrutanKamarPublik,
} from "@/features/kamar/server/kamar-queries";
import { cn } from "@/lib/cn";
import { uraiHalaman } from "@/lib/halaman";
import { linkWa } from "@/lib/whatsapp";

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
  // Kamar yang tidak bisa dipesan, ditampilkan sebagai pintu tertutup.
  const lainnya = [
    ...dipesan.map((nomor) => ({ nomor, slug: nomor, status: "TERBOOKING" as const })),
    ...terisi.map((nomor) => ({ nomor, slug: nomor, status: "TERISI" as const })),
  ];
  const linkTanya = env.WA_PENGELOLA
    ? linkWa(env.WA_PENGELOLA, "Halo, saya mau tanya soal kamar di Zanjabila Kos.")
    : null;
  const awal = (halaman - 1) * PER_HALAMAN_KAMAR_PUBLIK + 1;
  const akhir = awal + tampil.length - 1;

  return (
    <div className="flex flex-col gap-10">
      <div className="mx-[calc(50%-50vw)] -mt-6 bg-brand px-4 pt-10 pb-20 text-center text-white sm:-mt-10 sm:pt-12">
        <div className="dari-kiri">
          <h1 className="text-[36px] leading-[42px] sm:text-[48px] sm:leading-[54px]">
            {jumlahSemua === 0
              ? "Kamar di Zanjabila Kos"
              : jumlahKosong > 0
                ? `${jumlahKosong} kamar masih kosong`
                : "Semua kamar sedang terisi"}
          </h1>
          {jumlahSemua > 0 && (
            <p className="mx-auto mt-3 max-w-md text-lg">
              {jumlahKosong > 0
                ? "Pilih kamar untuk melihat foto, fasilitas, dan harganya."
                : "Cek lagi halaman ini nanti untuk kamar yang baru kosong."}
            </p>
          )}
        </div>
      </div>

      {jumlahKosong > 0 && (
        <div className="relative z-10 mx-auto -mt-20 flex w-full max-w-2xl flex-col gap-3 rounded-[20px] border border-garis bg-permukaan px-5 py-4">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:justify-between">
            <FilterSegmen label="Saring tipe kamar" opsi={opsi} />
            <PilihUrutanKamar urutan={urutan} tipe={tipe} />
          </div>
          {tampil.length > 0 && (
            <p className="text-center text-sm text-redup" aria-live="polite">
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
          <ul className="urut flex flex-wrap justify-center gap-3 sm:gap-6">
            {tampil.map((k) => (
              // Sedikit kamar: kartunya dibuat lebih besar supaya halaman tidak terasa kosong.
              <li key={k.id} className={cn("w-[calc(50%-6px)]", tampil.length <= 2 ? "sm:w-[440px]" : "sm:w-[340px]")}>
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

      {lainnya.length > 0 && (
        <section aria-labelledby="kamar-lainnya" className="pita mt-8 flex flex-col gap-6 py-4">
          <div className="text-center">
            <h2 id="kamar-lainnya" className="font-display text-[28px] leading-9">
              Kamar lainnya
            </h2>
            <p className="mt-1 text-redup">Pintunya sedang tertutup, sudah dipesan atau ditempati.</p>
          </div>
          <div className="border-b-8 border-brand-hover pt-2">
            <PapanKamar kamar={urutkanNomor(lainnya)} />
          </div>
        </section>
      )}

      {linkTanya && (
        <div className="gulir mt-4 flex flex-col items-center gap-4 rounded-[28px] bg-brand px-5 py-8 text-center text-white sm:flex-row sm:justify-between sm:px-10 sm:text-left">
          <div>
            <p className="font-display text-2xl">Masih bingung pilih yang mana?</p>
            <p className="mt-1">Tanyakan langsung ke pengelola, termasuk kapan kamar lain kosong.</p>
          </div>
          <a
            href={linkTanya}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonStyles({
              variant: "secondary",
              className: "shrink-0 rounded-full border-transparent px-7 focus-visible:outline-white",
            })}
          >
            Tanya lewat WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
