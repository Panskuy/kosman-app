import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { gayaTautan } from "@/components/ui/tautan";
import { FormPenghuni } from "@/features/penghuni/components/FormPenghuni";
import { tambahPenghuni } from "@/features/penghuni/server/penghuni-actions";
import { ambilKamarTersedia } from "@/features/penghuni/server/penghuni-queries";
import { tanggalHariIni } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Daftarkan Penghuni" };

export default async function TambahPenghuniPage() {
  await requirePermission({ penghuni: ["create"], user: ["create"] });
  const kamar = await ambilKamarTersedia();

  return (
    <div className="flex flex-col gap-6">
      <div className="kepala-admin">
        <Link href="/admin/penghuni" className={gayaTautan}>
          Kembali ke daftar penghuni
        </Link>
        <h1 className="text-[30px] leading-9">Daftarkan penghuni</h1>
        <p className="mt-1 max-w-prose text-sm text-redup">
          Untuk calon penghuni yang sudah sepakat lewat WhatsApp. Akun login dan data huniannya dibuat sekaligus, dan
          semua isian wajib lengkap.
        </p>
      </div>

      {kamar.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-[20px] border border-garis bg-permukaan p-6 text-sm">
          <p>Tidak ada kamar Kosong atau Terbooking. Penghuni baru butuh kamar yang belum ditempati.</p>
          <Link href="/admin/kamar" className={buttonStyles({ variant: "secondary" })}>
            Lihat daftar kamar
          </Link>
        </div>
      ) : (
        <div className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
          <FormPenghuni
            mode="tambah"
            action={tambahPenghuni}
            kamar={kamar}
            hariIni={tanggalHariIni()}
            batalHref="/admin/penghuni"
          />
        </div>
      )}
    </div>
  );
}
