import type { Metadata } from "next";
import Link from "next/link";

import { HalamanPenghuni } from "@/components/shared/HalamanPenghuni";
import { KotakTanggal } from "@/components/shared/KotakTanggal";
import { Panah } from "@/components/shared/Panah";
import { buttonStyles } from "@/components/ui/Button";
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
import { cn } from "@/lib/cn";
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
    <HalamanPenghuni
      judul={`Halo, ${user.name}`}
      keterangan={penghuni ? `Jatuh tempo bayar tiap tanggal ${penghuni.hariJatuhTempo}.` : undefined}
      aksi={penghuni?.kamarNomor ? <PelatKamar nomor={penghuni.kamarNomor} ukuran="besar" /> : undefined}
    >
      <DaftarPengingat pengingat={pengingat} />

      {!penghuni ? (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          Data hunian kamu belum dilengkapi pemilik kos. Tagihan akan muncul di sini setelah pemilik mencatat kamar
          yang kamu tempati.
        </p>
      ) : !utama ? (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          Belum ada tagihan. Tagihan bulanan muncul di sini setelah diterbitkan pemilik, dengan jatuh tempo tiap
          tanggal {penghuni.hariJatuhTempo}.
        </p>
      ) : (
        <>
          <KartuTagihan tagihan={utama} hariIni={hariIniWib()} />
          {sisaLain > 0 && (
            <p className="text-sm font-semibold text-danger">Masih ada {sisaLain} tagihan lain yang belum lunas.</p>
          )}
          <Link href="/penghuni/tagihan" className={cn(tautan, "group -mt-4 gap-1.5 self-end")}>
            Lihat semua tagihan dan riwayat bayar
            <Panah />
          </Link>
        </>
      )}

      <div className="grid items-start gap-6 sm:grid-cols-2">
        <section aria-labelledby="pengumuman-judul" className="flex min-w-0 flex-col gap-3">
          <div className="flex min-h-11 items-center justify-between gap-3">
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
            <ul className="urut flex flex-col gap-3">
              {pengumuman.map((p) => {
                const [hari, bulan] = formatTanggal(p.createdAt).split(" ");
                return (
                  <li key={p.id}>
                    <Link
                      href={`/penghuni/pengumuman#${idPengumuman(p.id)}`}
                      className="group flex items-center gap-3 rounded-[20px] border border-garis bg-permukaan p-3 transition-colors duration-150 hover:border-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <KotakTanggal atas={hari} bawah={bulan} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-semibold break-words">{p.judul}</span>
                        <span className="sr-only">{formatTanggal(p.createdAt)}</span>
                        <span className="line-clamp-2 text-sm break-words text-redup">{potongan(p.isi)}</span>
                      </span>
                      <Panah />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-[20px] border border-dashed border-garis-input p-4 text-redup">
              Belum ada pengumuman dari pengelola kos.
            </p>
          )}
        </section>

        <section aria-labelledby="komplain-saya" className="flex min-w-0 flex-col gap-3">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <h2 id="komplain-saya" className="font-display text-xl">
              Komplain saya
            </h2>
            {komplain.length > 0 && (
              <Link href="/penghuni/komplain" className={tautan}>
                Lihat semua
              </Link>
            )}
          </div>
          {komplainAktif.length > 0 ? (
            <>
              <DaftarKomplainSaya komplain={komplainAktif.slice(0, 3)} />
              <Link href="/penghuni/komplain/baru" className={buttonStyles({ variant: "secondary" })}>
                Buat komplain baru
              </Link>
            </>
          ) : (
            <div className="flex flex-col gap-3 rounded-[20px] border border-garis bg-permukaan p-4">
              <p className="text-redup">
                Tidak ada komplain yang sedang ditangani. Ada yang rusak di kamar atau area bersama?
              </p>
              <Link href="/penghuni/komplain/baru" className={buttonStyles({ variant: "secondary" })}>
                Buat komplain baru
              </Link>
            </div>
          )}
        </section>
      </div>
    </HalamanPenghuni>
  );
}
