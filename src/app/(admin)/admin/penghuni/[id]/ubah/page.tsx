import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { gayaTautan } from "@/components/ui/tautan";
import { FormPenghuni } from "@/features/penghuni/components/FormPenghuni";
import { ubahPenghuni } from "@/features/penghuni/server/penghuni-actions";
import { ambilPenghuni } from "@/features/penghuni/server/penghuni-queries";
import { keInputTanggal, tanggalHariIni } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Ubah Data Penghuni" };

type Props = { params: Promise<{ id: string }> };

export default async function UbahPenghuniPage({ params }: Props) {
  await requirePermission({ penghuni: ["update"] });
  const penghuni = await ambilPenghuni((await params).id);
  if (!penghuni) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="kepala-admin">
        <Link href={`/admin/penghuni/${penghuni.id}`} className={gayaTautan}>
          Kembali ke data {penghuni.user.name}
        </Link>
        <h1 className="text-[30px] leading-9">Ubah data penghuni</h1>
        <p className="mt-1 max-w-prose text-sm text-redup">
          Nama dan email login diubah di menu Akun Pengguna. Kamar diubah lewat tombol Pindah kamar.
        </p>
      </div>
      <div className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
        <FormPenghuni
          mode="ubah"
          action={ubahPenghuni}
          hariIni={tanggalHariIni()}
          batalHref={`/admin/penghuni/${penghuni.id}`}
          penghuni={{
            id: penghuni.id,
            noHp: penghuni.noHp,
            jenisIdentitas: penghuni.jenisIdentitas,
            jenisKelamin: penghuni.jenisKelamin,
            kontakDaruratNama: penghuni.kontakDaruratNama,
            kontakDaruratHp: penghuni.kontakDaruratHp,
            kontakDaruratHubungan: penghuni.kontakDaruratHubungan,
            tanggalMasuk: keInputTanggal(penghuni.tanggalMasuk),
            pasanganNama: penghuni.pasanganNama,
            pasanganNoHp: penghuni.pasanganNoHp,
            pasanganJenisKelamin: penghuni.pasanganJenisKelamin,
          }}
        />
      </div>
    </div>
  );
}
