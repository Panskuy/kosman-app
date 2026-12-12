import type { Metadata } from "next";
import Link from "next/link";

import { Ikon } from "@/components/shared/Ikon";
import { PindahBulan } from "@/components/shared/PindahBulan";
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
  const terpakai = total.pemasukan > 0 ? Math.round((total.pengeluaran / total.pemasukan) * 100) : 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="kepala-admin flex flex-wrap items-end justify-between gap-4">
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
        <p role="status" className="rounded-[20px] bg-ok-soft p-4 text-sm text-ok">
          Transaksi disimpan.
        </p>
      )}

      <section aria-labelledby="periode-judul" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="periode-judul" className="font-display text-[22px] leading-7">
            {label}
          </h2>
          <PindahBulan
            sebelum={{ href: `/admin/keuangan?periode=${kunciPeriode(sebelum)}`, label: labelPeriode(sebelum) }}
            sesudah={{ href: `/admin/keuangan?periode=${kunciPeriode(sesudah)}`, label: labelPeriode(sesudah) }}
          />
        </div>

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div className="rounded-[20px] bg-brand p-5 text-white sm:col-span-2 lg:col-span-1">
            <dt className="text-sm">Selisih</dt>
            <dd className="mt-1 font-display text-[34px] leading-10 tabular-nums">
              {total.selisih < 0 ? `minus ${formatRupiah(-total.selisih)}` : formatRupiah(total.selisih)}
            </dd>
            {total.pemasukan > 0 && (
              <dd className="mt-3">
                {/* Seberapa besar pemasukan yang terpakai; angkanya tertulis di bawahnya. */}
                <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-white/25">
                  <span className="block h-full rounded-full bg-kuningan" style={{ width: `${Math.min(terpakai, 100)}%` }} />
                </span>
                <span className="mt-1.5 block text-[13px]">Pengeluaran {terpakai}% dari pemasukan</span>
              </dd>
            )}
          </div>
          {[
            { label: "Pemasukan", nilai: total.pemasukan, ikon: "tambah" as const, warna: "bg-ok-soft text-ok", teks: "text-ok" },
            { label: "Pengeluaran", nilai: total.pengeluaran, ikon: "kurang" as const, warna: "bg-danger-soft text-danger", teks: "text-danger" },
          ].map((r) => (
            <div key={r.label} className="flex flex-col justify-between gap-4 rounded-[20px] border border-garis bg-permukaan p-5">
              <dt className="flex items-center gap-3 text-sm font-semibold">
                <Ikon nama={r.ikon} className={r.warna} />
                {r.label}
              </dt>
              <dd className={cn("font-display text-[28px] leading-9 tabular-nums", r.teks)}>{formatRupiah(r.nilai)}</dd>
            </div>
          ))}
        </dl>

        {transaksi.length === 0 ? (
          <p className="rounded-[20px] border border-garis bg-permukaan p-4 text-sm">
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
