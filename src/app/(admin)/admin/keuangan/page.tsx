import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { roleHasPermission } from "@/config/permissions";
import { DaftarTransaksi, type TransaksiBaris } from "@/features/keuangan/components/DaftarTransaksi";
import { ambilTransaksiPeriode, type TransaksiTampil } from "@/features/keuangan/server/keuangan-queries";
import { geserPeriode, kunciPeriode, labelPeriode, periodeBerjalan, uraiPeriode } from "@/features/pembayaran/periode";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Pemasukan & Pengeluaran" };

type Props = { searchParams: Promise<{ periode?: string | string[]; disimpan?: string }> };

const tautanPeriode =
  "inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function keBaris(t: TransaksiTampil): TransaksiBaris {
  return {
    id: t.id,
    jenis: t.jenis,
    tanggal: formatTanggal(t.tanggal),
    kategori: t.kategori.nama,
    keterangan: t.keterangan,
    nominal: formatRupiah(t.nominal),
    otomatis: t.otomatis,
    dicatatOleh: t.dicatatOleh.name,
  };
}

export default async function KeuanganPage({ searchParams }: Props) {
  const session = await requirePermission({ keuangan: ["read"] });
  const bolehCatat = roleHasPermission(session.role, { keuangan: ["create"] });
  const bolehUbah = roleHasPermission(session.role, { keuangan: ["update"] });
  const bolehHapus = roleHasPermission(session.role, { keuangan: ["delete"] });

  const sp = await searchParams;
  const periode = uraiPeriode(sp.periode) ?? periodeBerjalan();
  const { transaksi, jumlah, terpotong, total } = await ambilTransaksiPeriode(periode);

  const label = labelPeriode(periode);
  const sebelum = geserPeriode(periode, -1);
  const sesudah = geserPeriode(periode, 1);

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-9">Pemasukan & Pengeluaran</h1>
          <p className="mt-1 text-sm text-redup">
            Sewa bulanan tercatat otomatis saat bukti bayar diterima. Pemasukan dan pengeluaran lain dicatat di sini.
          </p>
        </div>
        {bolehCatat && (
          <Link href={`/admin/keuangan/baru?periode=${kunciPeriode(periode)}`} className={buttonStyles()}>
            Catat transaksi
          </Link>
        )}
      </div>

      {sp.disimpan === "1" && (
        <p role="status" className="rounded-[14px] bg-ok-soft p-4 text-sm text-ok">
          Transaksi disimpan.
        </p>
      )}

      <section aria-labelledby="periode-judul" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <h2 id="periode-judul" className="font-display text-[22px] leading-7">
            {label}
          </h2>
          <nav aria-label="Pilih bulan" className="flex flex-wrap gap-x-5">
            <Link href={`/admin/keuangan?periode=${kunciPeriode(sebelum)}`} className={tautanPeriode}>
              Sebelumnya: {labelPeriode(sebelum)}
            </Link>
            <Link href={`/admin/keuangan?periode=${kunciPeriode(sesudah)}`} className={tautanPeriode}>
              Berikutnya: {labelPeriode(sesudah)}
            </Link>
          </nav>
        </div>

        <dl className="grid gap-x-8 gap-y-3 rounded-[14px] border border-garis bg-permukaan p-4 sm:grid-cols-3 sm:p-5">
          <div>
            <dt className="text-sm text-redup">Pemasukan</dt>
            <dd className="text-xl font-semibold text-ok tabular-nums">{formatRupiah(total.pemasukan)}</dd>
          </div>
          <div>
            <dt className="text-sm text-redup">Pengeluaran</dt>
            <dd className="text-xl font-semibold text-danger tabular-nums">{formatRupiah(total.pengeluaran)}</dd>
          </div>
          <div>
            <dt className="text-sm text-redup">Selisih</dt>
            <dd className={cn("text-xl font-semibold tabular-nums", total.selisih < 0 && "text-danger")}>
              {total.selisih < 0 ? `minus ${formatRupiah(-total.selisih)}` : formatRupiah(total.selisih)}
            </dd>
          </div>
        </dl>

        {transaksi.length === 0 ? (
          <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
            Belum ada transaksi di {label}.
            {bolehCatat && " Pilih Catat transaksi untuk mencatat pemasukan atau pengeluaran."}
          </p>
        ) : (
          <>
            {terpotong && (
              <p className="text-sm text-redup">
                Menampilkan {transaksi.length} dari {jumlah} transaksi terbaru. Total di atas menghitung semuanya.
              </p>
            )}
            <DaftarTransaksi transaksi={transaksi.map(keBaris)} bolehUbah={bolehUbah} bolehHapus={bolehHapus} />
          </>
        )}
      </section>
    </div>
  );
}
