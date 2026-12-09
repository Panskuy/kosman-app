import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { gayaTautan } from "@/components/ui/tautan";
import { FormPenghuni } from "@/features/penghuni/components/FormPenghuni";
import { tambahPenghuni } from "@/features/penghuni/server/penghuni-actions";
import { ambilAkunTanpaDataPenghuni, ambilKamarTersedia } from "@/features/penghuni/server/penghuni-queries";
import { tanggalHariIni } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Tambah Penghuni" };

type Props = { searchParams: Promise<{ akun?: string | string[] }> };

export default async function TambahPenghuniPage({ searchParams }: Props) {
  await requirePermission({ penghuni: ["create"] });
  const { akun: akunParam } = await searchParams;

  const [akun, kamar] = await Promise.all([ambilAkunTanpaDataPenghuni(), ambilKamarTersedia()]);
  // Hanya dipakai sebagai pilihan awal, dan hanya jika ada di daftar akun yang sah.
  const akunTerpilih = akun.find((a) => a.id === akunParam)?.id;

  const kurang = akun.length === 0 ? "akun" : kamar.length === 0 ? "kamar" : null;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link href="/admin/penghuni" className={gayaTautan}>
          Kembali ke daftar penghuni
        </Link>
        <h1 className="text-[30px] leading-9">Tambah penghuni</h1>
        <p className="mt-1 text-sm text-redup">Lengkapi data penghuni yang sudah punya akun login.</p>
      </div>

      {kurang === "akun" && (
        <div className="flex flex-col items-start gap-3 rounded-[14px] border border-garis bg-permukaan p-6 text-sm">
          <p>Semua akun penghuni sudah punya data, atau belum ada akun penghuni sama sekali.</p>
          <Link href="/admin/pengguna/baru" className={buttonStyles()}>
            Buat akun penghuni
          </Link>
        </div>
      )}
      {kurang === "kamar" && (
        <div className="flex flex-col items-start gap-3 rounded-[14px] border border-garis bg-permukaan p-6 text-sm">
          <p>Tidak ada kamar Kosong atau Terbooking. Penghuni baru butuh kamar yang belum ditempati.</p>
          <Link href="/admin/kamar" className={buttonStyles({ variant: "secondary" })}>
            Lihat daftar kamar
          </Link>
        </div>
      )}

      {!kurang && (
        <div className="rounded-[14px] border border-garis bg-permukaan p-4 sm:p-6">
          <FormPenghuni
            mode="tambah"
            action={tambahPenghuni}
            akun={akun}
            kamar={kamar}
            akunTerpilih={akunTerpilih}
            hariIni={tanggalHariIni()}
            batalHref="/admin/penghuni"
          />
        </div>
      )}
    </div>
  );
}
