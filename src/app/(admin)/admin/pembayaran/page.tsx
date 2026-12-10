import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { roleHasPermission } from "@/config/permissions";
import { DaftarStatusTagihan } from "@/features/pembayaran/components/DaftarStatusTagihan";
import { PanelAntrean, type ItemAntreanTampil } from "@/features/pembayaran/components/PanelAntrean";
import { TerbitkanTagihan } from "@/features/pembayaran/components/TerbitkanTagihan";
import { sisaHari } from "@/features/pembayaran/pengingat";
import {
  geserPeriode,
  hariIniWib,
  kunciPeriode,
  labelPeriode,
  periodeBerjalan,
  periodeBolehDiterbitkan,
  samaPeriode,
  uraiPeriode,
} from "@/features/pembayaran/periode";
import {
  ambilAntreanVerifikasi,
  ambilStatusPeriode,
  type ItemAntrean,
} from "@/features/pembayaran/server/pembayaran-queries";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Pembayaran" };

type Props = { searchParams: Promise<{ periode?: string | string[] }> };

function keTampilan(p: ItemAntrean): ItemAntreanTampil {
  return {
    id: p.id,
    nama: p.tagihan.penghuni.user.name,
    kamarNomor: p.tagihan.penghuni.kamar?.nomor ?? null,
    periode: labelPeriode(p.tagihan),
    nominal: formatRupiah(p.nominal),
    jatuhTempo: formatTanggal(p.tagihan.jatuhTempo),
    dikirim: formatTanggal(p.createdAt),
    // Hari kalender (WIB) bukti dikirim setelah jatuh tempo; 0 jika tepat waktu.
    terlambatHari: Math.max(0, -sisaHari(p.tagihan.jatuhTempo, hariIniWib(p.createdAt))),
    bukti: p.bukti,
  };
}

const tautanPeriode =
  "inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export default async function PembayaranPage({ searchParams }: Props) {
  const session = await requirePermission({ tagihan: ["read-all"] });
  const bolehVerifikasi = roleHasPermission(session.role, {
    tagihan: ["verify"],
  });
  const bolehTerbitkan = roleHasPermission(session.role, {
    tagihan: ["create"],
  });
  const bolehRiwayat = roleHasPermission(session.role, {
    tagihan: ["read-riwayat"],
  });

  const sekarang = new Date();
  const periode = uraiPeriode((await searchParams).periode) ?? periodeBerjalan(sekarang);
  const [antrean, status] = await Promise.all([
    bolehVerifikasi ? ambilAntreanVerifikasi() : Promise.resolve(null),
    ambilStatusPeriode(periode),
  ]);

  const label = labelPeriode(periode);
  const sebelum = geserPeriode(periode, -1);
  const sesudah = geserPeriode(periode, 1);
  const bisaDiterbitkan = bolehTerbitkan && periodeBolehDiterbitkan(sekarang).some((p) => samaPeriode(p, periode));
  const hitung = (s: string) => status.tagihan.filter((t) => t.status === s).length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-9">Pembayaran</h1>
          <p className="mt-1 text-sm text-redup">
            {bolehVerifikasi
              ? "Periksa bukti transfer penghuni, lalu pantau siapa yang sudah dan belum bayar."
              : "Status bayar penghuni per bulan. Verifikasi bukti transfer dilakukan pemilik."}
          </p>
        </div>
        {bolehRiwayat && (
          <Link href="/admin/pembayaran/riwayat" className={buttonStyles({ variant: "secondary" })}>
            Riwayat pembayaran
          </Link>
        )}
      </div>

      {antrean && <PanelAntrean items={antrean.map(keTampilan)} />}

      <section aria-labelledby="status-judul" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <h2 id="status-judul" className="font-display text-[22px] leading-7">
              Status {label}
            </h2>
            {status.tagihan.length > 0 && (
              <p className="mt-1 text-sm text-redup">
                {hitung("LUNAS")} lunas · {hitung("MENUNGGU_VERIFIKASI")} menunggu verifikasi · {hitung("BELUM_BAYAR")}{" "}
                belum bayar
              </p>
            )}
          </div>
          <nav aria-label="Pilih bulan" className="flex flex-wrap gap-x-5">
            <Link href={`/admin/pembayaran?periode=${kunciPeriode(sebelum)}`} className={tautanPeriode}>
              Sebelumnya: {labelPeriode(sebelum)}
            </Link>
            <Link href={`/admin/pembayaran?periode=${kunciPeriode(sesudah)}`} className={tautanPeriode}>
              Berikutnya: {labelPeriode(sesudah)}
            </Link>
          </nav>
        </div>

        {status.belumDitagih > 0 && (
          <p className="rounded-[14px] bg-warn-soft p-4 text-sm text-warn">
            {status.belumDitagih} penghuni aktif belum punya tagihan {label}.
            {!bolehTerbitkan && " Tagihan diterbitkan oleh pemilik."}
            {bolehTerbitkan &&
              !bisaDiterbitkan &&
              " Tagihan hanya bisa diterbitkan untuk bulan lalu, bulan ini, dan bulan depan."}
          </p>
        )}
        {/* Selalu di tempat yang sama, agar dialog dan pesan berhasilnya tidak hilang saat daftar diperbarui. */}
        {bisaDiterbitkan && (
          <div>
            <TerbitkanTagihan periode={{ kunci: kunciPeriode(periode), label }} />
          </div>
        )}

        {status.tagihan.length === 0 ? (
          <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
            Belum ada tagihan {label}.
            {status.belumDitagih === 0 && " Tidak ada penghuni aktif yang perlu ditagih untuk bulan ini."}
          </p>
        ) : (
          <DaftarStatusTagihan tagihan={status.tagihan} hariIni={hariIniWib(sekarang)} />
        )}
      </section>
    </div>
  );
}
