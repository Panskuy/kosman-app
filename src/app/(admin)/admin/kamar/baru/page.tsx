import type { Metadata } from "next";
import Link from "next/link";

import { gayaTautan } from "@/components/ui/tautan";
import { FormKamar } from "@/features/kamar/components/FormKamar";
import { buatKamar } from "@/features/kamar/server/kamar-actions";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Tambah Kamar" };

export default async function TambahKamarPage() {
  await requirePermission({ kamar: ["create"] });

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="kepala-admin">
        <Link href="/admin/kamar" className={gayaTautan}>
          Kembali ke daftar kamar
        </Link>
        <h1 className="text-[30px] leading-9">Tambah kamar</h1>
        <p className="mt-1 text-sm text-redup">
          Kamar baru berstatus Kosong. Foto ditambahkan di langkah berikutnya.
        </p>
      </div>
      <div className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
        <FormKamar action={buatKamar} batalHref="/admin/kamar" />
      </div>
    </div>
  );
}
