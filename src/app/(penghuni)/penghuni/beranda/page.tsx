import type { Metadata } from "next";
import Link from "next/link";

import { PelatKamar } from "@/components/ui/PelatKamar";
import { DaftarKomplainSaya } from "@/features/komplain/components/DaftarKomplainSaya";
import { ambilKomplainSaya } from "@/features/komplain/server/komplain-queries";
import { DaftarPengingat } from "@/features/notifikasi/components/DaftarPengingat";
import { ambilPengingatSaya } from "@/features/notifikasi/server/notifikasi-queries";
import { KartuTagihan } from "@/features/pembayaran/components/KartuTagihan";
import { hariIniWib } from "@/features/pembayaran/periode";
import { ambilTagihanSaya, type TagihanSaya } from "@/features/pembayaran/server/pembayaran-queries";
import { idPengumuman } from "@/features/pengumuman/components/DaftarPengumuman";
import { ambilPengumuman } from "@/features/pengumuman/server/pengumuman-queries";
import { formatTanggal } from "@/lib/format";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Beranda" };

/** Tagihan yang paling perlu perhatian: yang belum lunas paling lama, atau tagihan terbaru jika semua lunas. */
function tagihanUtama(tagihan: TagihanSaya[]): TagihanSaya | undefined {
  const belumLunas = tagihan.filter((t) => t.status !== "LUNAS");
  return belumLunas.at(-1) ?? tagihan[0];
}

const tautan =
  "inline-flex min-h-11 items-center self-start font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** Potongan isi untuk baris ringkas: satu baris, maksimal sekitar 90 karakter. */
function potongan(isi: string) {
  const satuBaris = isi.replace(/\s+/g, " ");
  return satuBaris.length > 90 ? `${satuBaris.slice(0, 90).trimEnd()}...` : satuBaris;
}

export default async function PenghuniBerandaPage() {
  const { user } = await requireRole("penghuni");
  const [{ penghuni, tagihan }, komplain, pengumuman, pengingat] = await Promise.all([
    ambilTagihanSaya(),
    ambilKomplainSaya(),
    ambilPengumuman(2),
    ambilPengingatSaya(),
  ]);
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

      <DaftarPengingat pengingat={pengingat} />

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
            className={tautan}
          >
            Lihat semua tagihan dan riwayat bayar
          </Link>
        </>
      )}

      <section aria-labelledby="pengumuman-judul" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="pengumuman-judul" className="font-display text-xl">
            Pengumuman
          </h2>
          {pengumuman.length > 0 && (
            <Link href="/penghuni/pengumuman" className={tautan}>
              Lihat semua
            </Link>
          )}
        </div>
        {pengumuman.length > 0 ? (
          <ul className="divide-y divide-garis overflow-hidden rounded-[14px] border border-garis bg-permukaan">
            {pengumuman.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/penghuni/pengumuman#${idPengumuman(p.id)}`}
                  className="flex flex-col gap-1 px-4 py-3.5 hover:bg-segmen focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                >
                  <span className="font-semibold break-words">{p.judul}</span>
                  <span className="text-sm break-words text-redup">
                    {formatTanggal(p.createdAt)} · {potongan(p.isi)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-redup">Belum ada pengumuman dari pengelola kos.</p>
        )}
      </section>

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
          className={tautan}
        >
          {komplainAktif.length > 3 ? `Lihat semua ${komplainAktif.length} komplain aktif` : "Buat komplain baru"}
        </Link>
      </section>
    </div>
  );
}
