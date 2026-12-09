import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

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
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link href={`/admin/penghuni/${penghuni.id}`} className="text-sm text-neutral-600 hover:text-neutral-900">
          ← {penghuni.user.name}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Ubah data penghuni</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Nama dan email login diubah di menu Akun Pengguna. Kamar diubah lewat tombol Pindah kamar.
        </p>
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white p-6">
        <FormPenghuni
          mode="ubah"
          action={ubahPenghuni}
          hariIni={tanggalHariIni()}
          batalHref={`/admin/penghuni/${penghuni.id}`}
          penghuni={{
            id: penghuni.id,
            noHp: penghuni.noHp,
            jenisIdentitas: penghuni.jenisIdentitas,
            kontakDaruratNama: penghuni.kontakDaruratNama,
            kontakDaruratHp: penghuni.kontakDaruratHp,
            kontakDaruratHubungan: penghuni.kontakDaruratHubungan,
            tanggalMasuk: keInputTanggal(penghuni.tanggalMasuk),
          }}
        />
      </div>
    </div>
  );
}
