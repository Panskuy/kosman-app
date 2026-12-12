import type { Metadata } from "next";
import Link from "next/link";

import { FormTransaksi } from "@/features/keuangan/components/FormTransaksi";
import { catatTransaksi } from "@/features/keuangan/server/keuangan-actions";
import { ambilKategoriManual } from "@/features/keuangan/server/keuangan-queries";
import { kunciPeriode, uraiPeriode } from "@/features/pembayaran/periode";
import { tanggalHariIni } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Catat Transaksi" };

type Props = { searchParams: Promise<{ periode?: string | string[] }> };

export default async function CatatTransaksiPage({ searchParams }: Props) {
  await requirePermission({ keuangan: ["create"] });
  const periode = uraiPeriode((await searchParams).periode);
  const kembali = periode ? `/admin/keuangan?periode=${kunciPeriode(periode)}` : "/admin/keuangan";
  const kategori = await ambilKategoriManual();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="kepala-admin">
        <Link
          href={kembali}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Kembali ke Pemasukan & Pengeluaran
        </Link>
        <h1 className="text-[30px] leading-9">Catat transaksi</h1>
        <p className="mt-1 text-sm text-redup">Untuk pemasukan di luar sewa, dan semua pengeluaran kos.</p>
      </div>
      <div className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
        {kategori.length === 0 ? (
          <p className="text-sm">
            Belum ada kategori keuangan yang bisa dipilih. Kategori disiapkan pengembang aplikasi bersama pemilik kos.
          </p>
        ) : (
          <FormTransaksi action={catatTransaksi} kategori={kategori} batalHref={kembali} hariIni={tanggalHariIni()} />
        )}
      </div>
    </div>
  );
}
