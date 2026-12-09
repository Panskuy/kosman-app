import type { Metadata } from "next";
import Link from "next/link";

import { PelatKamar } from "@/components/ui/PelatKamar";
import { DaftarKomplainSaya } from "@/features/komplain/components/DaftarKomplainSaya";
import { ambilKomplainSaya } from "@/features/komplain/server/komplain-queries";
import { KartuTagihan } from "@/features/pembayaran/components/KartuTagihan";
import { hariIniWib } from "@/features/pembayaran/periode";
import { ambilTagihanSaya, type TagihanSaya } from "@/features/pembayaran/server/pembayaran-queries";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Beranda" };

/** Tagihan yang paling perlu perhatian: yang belum lunas paling lama, atau tagihan terbaru jika semua lunas. */
function tagihanUtama(tagihan: TagihanSaya[]): TagihanSaya | undefined {
  const belumLunas = tagihan.filter((t) => t.status !== "LUNAS");
  return belumLunas.at(-1) ?? tagihan[0];
}

// TODO(FE, 1.4.5): tambahkan pengumuman terbaru setelah modulnya dibuat.
export default async function PenghuniBerandaPage() {
  const { user } = await requireRole("penghuni");
  const [{ penghuni, tagihan }, komplain] = await Promise.all([ambilTagihanSaya(), ambilKomplainSaya()]);
  const komplainAktif = komplain.filter((k) => k.status !== "SELESAI");
  const utama = tagihanUtama(tagihan);
  const jumlahBelumLunas = tagihan.filter((t) => t.status !== "LUNAS").length;
  const sisaLain = utama && utama.status !== "LUNAS" ? jumlahBelumLunas - 1 : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] leading-8">Halo, {user.name}</h1>
        {penghuni?.kamarNomor && <PelatKamar nomor={penghuni.kamarNomor} />}
      </div>

      {!penghuni ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Data hunian kamu belum dilengkapi pemilik kos. Tagihan akan muncul di sini setelah pemilik mencatat kamar
          yang kamu tempati.
        </p>
      ) : !utama ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Belum ada tagihan. Tagihan bulanan muncul di sini setelah diterbitkan pemilik, dengan jatuh tempo tiap
          tanggal {penghuni.hariJatuhTempo}.
        </p>
      ) : (
        <>
          {utama.status === "LUNAS" && <p className="text-redup">Semua tagihan kamu sudah lunas.</p>}
          <KartuTagihan tagihan={utama} hariIni={hariIniWib()} />
          {sisaLain > 0 && (
            <p className="text-sm font-semibold text-danger">Masih ada {sisaLain} tagihan lain yang belum lunas.</p>
          )}
          <Link
            href="/penghuni/tagihan"
            className="inline-flex min-h-11 items-center self-start font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Lihat semua tagihan dan riwayat bayar
          </Link>
        </>
      )}

      <section aria-labelledby="komplain-saya" className="flex flex-col gap-3">
        <h2 id="komplain-saya" className="font-display text-xl">
          Komplain saya
        </h2>
        {komplainAktif.length > 0 ? (
          <DaftarKomplainSaya komplain={komplainAktif.slice(0, 3)} />
        ) : (
          <p className="text-redup">Tidak ada komplain yang sedang ditangani.</p>
        )}
        <Link
          href={komplainAktif.length > 3 ? "/penghuni/komplain" : "/penghuni/komplain/baru"}
          className="inline-flex min-h-11 items-center self-start font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {komplainAktif.length > 3 ? `Lihat semua ${komplainAktif.length} komplain aktif` : "Buat komplain baru"}
        </Link>
      </section>
    </div>
  );
}
