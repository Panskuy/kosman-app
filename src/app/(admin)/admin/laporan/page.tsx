import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { roleHasPermission } from "@/config/permissions";
import { JENIS_TRANSAKSI_LABEL } from "@/features/keuangan/schemas/keuangan-schema";
import { ambilLaporanBulanan } from "@/features/laporan/server/laporan-queries";
import { STATUS_TAGIHAN_LABEL } from "@/features/pembayaran/schemas/pembayaran-schema";
import {
  geserPeriode,
  kunciPeriode,
  labelPeriode,
  namaBulan,
  periodeBerjalan,
  uraiPeriode,
  type Periode,
} from "@/features/pembayaran/periode";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Laporan Bulanan" };

type Props = {
  searchParams: Promise<{ periode?: string | string[]; bulan?: string | string[]; tahun?: string | string[] }>;
};

/** Dari tautan (?periode=2026-12) atau form pilih bulan (?bulan=12&tahun=2026). */
function bacaPeriode(sp: Awaited<Props["searchParams"]>): Periode | null {
  if (typeof sp.bulan === "string" && typeof sp.tahun === "string") {
    return uraiPeriode(`${sp.tahun}-${sp.bulan.padStart(2, "0")}`);
  }
  return uraiPeriode(sp.periode);
}

const BULAN = Array.from({ length: 12 }, (_, i) => i + 1);

const tautanPeriode =
  "inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const kotak = "rounded-[14px] border border-garis bg-permukaan";
const judulBagian = "font-display text-[22px] leading-7";

function Rupiah({ nilai, className }: { nilai: number; className?: string }) {
  return (
    <span className={cn("tabular-nums", nilai < 0 && "text-danger", className)}>
      {nilai < 0 ? `minus ${formatRupiah(-nilai)}` : formatRupiah(nilai)}
    </span>
  );
}

export default async function LaporanPage({ searchParams }: Props) {
  const session = await requirePermission({ laporan: ["read"] });
  const bolehEkspor = roleHasPermission(session.role, { laporan: ["export"] });

  const sp = await searchParams;
  const berjalan = periodeBerjalan();
  const periode = bacaPeriode(sp) ?? berjalan;
  const lap = await ambilLaporanBulanan(periode);

  const kunci = kunciPeriode(periode);
  const sebelum = geserPeriode(periode, -1);
  const sesudah = geserPeriode(periode, 1);
  // Lima tahun terakhir; tahun yang sedang dibuka lewat tautan tetap ada di pilihan.
  const daftarTahun = [...new Set([...Array.from({ length: 5 }, (_, i) => berjalan.tahun - i), periode.tahun])].sort(
    (a, b) => b - a,
  );

  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-9">Laporan Bulanan</h1>
          <p className="mt-1 text-sm text-redup">
            Rekap pemasukan, pengeluaran, dan penunggak per bulan. Bisa diunduh untuk arsip atau dicetak.
          </p>
        </div>
        {bolehEkspor && (
          <div className="flex flex-wrap gap-3">
            <a href={`/admin/laporan/unduh?periode=${kunci}&format=pdf`} className={buttonStyles()} download>
              Unduh PDF
            </a>
            <a
              href={`/admin/laporan/unduh?periode=${kunci}&format=xlsx`}
              className={buttonStyles({ variant: "secondary" })}
              download
            >
              Unduh Excel
            </a>
          </div>
        )}
      </div>

      <section aria-labelledby="ringkasan-judul" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <h2 id="ringkasan-judul" className={judulBagian}>
            {lap.label}
          </h2>
          <nav aria-label="Pilih bulan" className="flex flex-wrap gap-x-5">
            <Link href={`/admin/laporan?periode=${kunciPeriode(sebelum)}`} className={tautanPeriode}>
              Sebelumnya: {labelPeriode(sebelum)}
            </Link>
            <Link href={`/admin/laporan?periode=${kunciPeriode(sesudah)}`} className={tautanPeriode}>
              Berikutnya: {labelPeriode(sesudah)}
            </Link>
          </nav>
        </div>

        <form action="/admin/laporan" className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pilih-bulan">Bulan</Label>
            <Select id="pilih-bulan" name="bulan" defaultValue={String(periode.bulan)} className="w-40">
              {BULAN.map((b) => (
                <option key={b} value={b}>
                  {namaBulan(b)}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pilih-tahun">Tahun</Label>
            <Select id="pilih-tahun" name="tahun" defaultValue={String(periode.tahun)} className="w-28">
              {daftarTahun.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
          <button type="submit" className={buttonStyles({ variant: "secondary" })}>
            Tampilkan
          </button>
        </form>

        {lap.terpotong && (
          <p role="alert" className="rounded-[14px] bg-warn-soft p-4 text-sm text-warn">
            Transaksi bulan ini terlalu banyak sehingga hanya sebagian yang dihitung. Angka di bawah belum lengkap;
            hubungi pengembang aplikasi.
          </p>
        )}

        <div className={cn(kotak, "grid gap-6 p-4 sm:grid-cols-[1fr_auto] sm:p-5")}>
          <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[auto_auto] sm:justify-start">
            <dt className="text-redup">Sewa bulanan</dt>
            <dd className="font-semibold">
              <Rupiah nilai={lap.pemasukan.sewa} />
            </dd>
            <dt className="text-redup">Deposit / DP</dt>
            <dd className="font-semibold">
              <Rupiah nilai={lap.pemasukan.deposit} />
            </dd>
            <dt className="text-redup">Pemasukan lain</dt>
            <dd className="font-semibold">
              <Rupiah nilai={lap.pemasukan.lain} />
            </dd>
          </dl>
          <dl className="grid gap-y-3 border-t border-garis pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
            <div>
              <dt className="text-sm text-redup">Total pemasukan</dt>
              <dd className="text-xl font-semibold text-ok">
                <Rupiah nilai={lap.pemasukan.total} />
              </dd>
            </div>
            <div>
              <dt className="text-sm text-redup">Total pengeluaran</dt>
              <dd className="text-xl font-semibold text-danger">
                <Rupiah nilai={lap.pengeluaran.total} />
              </dd>
            </div>
            <div>
              <dt className="text-sm text-redup">Selisih</dt>
              <dd className="text-xl font-semibold">
                <Rupiah nilai={lap.selisih} />
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="pengeluaran-judul" className="flex flex-col gap-3">
        <h2 id="pengeluaran-judul" className={judulBagian}>
          Pengeluaran per kategori
        </h2>
        {lap.pengeluaran.perKategori.length === 0 ? (
          <p className={cn(kotak, "p-4 text-sm")}>Tidak ada pengeluaran di {lap.label}.</p>
        ) : (
          <ul className={cn(kotak, "divide-y divide-garis")}>
            {lap.pengeluaran.perKategori.map((k) => (
              <li key={k.kategori} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                <span>
                  <span className="font-semibold">{k.kategori}</span>
                  <span className="text-sm text-redup"> · {k.jumlah} transaksi</span>
                </span>
                <Rupiah nilai={k.total} className="font-semibold" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="penunggak-judul" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="penunggak-judul" className={judulBagian}>
            Penunggak
          </h2>
          {lap.tunggakan.daftar.length > 0 && (
            <p className="text-sm">
              Total <Rupiah nilai={lap.tunggakan.total} className="font-semibold" />
            </p>
          )}
        </div>
        <p className="text-sm text-redup">
          Tagihan sampai {lap.label} yang belum lunas, menurut status hari ini. Bulan yang lebih lama ikut tampil.
        </p>
        {lap.tunggakan.daftar.length === 0 ? (
          <p className={cn(kotak, "p-4 text-sm")}>Semua tagihan sampai {lap.label} sudah lunas.</p>
        ) : (
          <ul className={cn(kotak, "divide-y divide-garis")}>
            {lap.tunggakan.daftar.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {t.nama}
                    <span className="font-normal text-redup">
                      {" · "}
                      {t.kamar ? `Kamar ${t.kamar}` : t.sudahKeluar ? "Sudah keluar" : "Tanpa kamar"}
                    </span>
                  </p>
                  <p className="text-sm text-redup">
                    {t.periode} · jatuh tempo {formatTanggal(t.jatuhTempo)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Chip nada={t.status === "MENUNGGU_VERIFIKASI" ? "netral" : t.lewatJatuhTempo ? "danger" : "warn"}>
                    {t.lewatJatuhTempo && t.status !== "MENUNGGU_VERIFIKASI"
                      ? "Lewat jatuh tempo"
                      : STATUS_TAGIHAN_LABEL[t.status]}
                  </Chip>
                  <Rupiah nilai={t.nominal} className="font-semibold" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="riwayat-judul" className="flex flex-col gap-3">
        <h2 id="riwayat-judul" className={judulBagian}>
          Riwayat transaksi
        </h2>
        {lap.transaksi.length === 0 ? (
          <p className={cn(kotak, "p-4 text-sm")}>Tidak ada transaksi di {lap.label}.</p>
        ) : (
          <ol className={cn(kotak, "divide-y divide-garis")}>
            {lap.transaksi.map((t) => (
              <li key={t.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                <div className="min-w-0">
                  <p>
                    <span className="font-semibold">{t.kategori}</span>
                    <span className="text-sm text-redup">
                      {" · "}
                      {formatTanggal(t.tanggal)} · {JENIS_TRANSAKSI_LABEL[t.jenis]}
                    </span>
                  </p>
                  {t.keterangan && <p className="text-sm break-words text-redup">{t.keterangan}</p>}
                </div>
                <span
                  className={cn("font-semibold tabular-nums", t.jenis === "PEMASUKAN" ? "text-ok" : "text-danger")}
                >
                  {t.jenis === "PEMASUKAN" ? "+" : "minus "}
                  {formatRupiah(t.nominal)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
