import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { FormTransaksi } from "@/features/keuangan/components/FormTransaksi";
import { idSchema } from "@/features/keuangan/schemas/keuangan-schema";
import { ubahTransaksi } from "@/features/keuangan/server/keuangan-actions";
import { ambilKategoriManual, ambilTransaksiManual } from "@/features/keuangan/server/keuangan-queries";
import { kunciPeriode } from "@/features/pembayaran/periode";
import { keInputTanggal, tanggalHariIni } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Ubah Transaksi" };

type Props = { params: Promise<{ id: string }> };

export default async function UbahTransaksiPage({ params }: Props) {
  await requirePermission({ keuangan: ["update"] });
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const [transaksi, kategori] = await Promise.all([ambilTransaksiManual(id.data), ambilKategoriManual()]);
  // Transaksi otomatis (dari pembayaran/booking) tidak bisa diubah: diperlakukan seperti tidak ada.
  if (!transaksi) notFound();

  const t = transaksi.tanggal;
  const kembali = `/admin/keuangan?periode=${kunciPeriode({ tahun: t.getUTCFullYear(), bulan: t.getUTCMonth() + 1 })}`;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="kepala-admin">
        <Link
          href={kembali}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Kembali ke Pemasukan & Pengeluaran
        </Link>
        <h1 className="text-[30px] leading-9">Ubah transaksi</h1>
      </div>
      <div className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
        <FormTransaksi
          action={ubahTransaksi}
          kategori={kategori}
          batalHref={kembali}
          hariIni={tanggalHariIni()}
          awal={{ ...transaksi, tanggal: keInputTanggal(transaksi.tanggal) }}
        />
      </div>
    </div>
  );
}
