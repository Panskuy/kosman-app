import type { Metadata } from "next";
import Link from "next/link";

import { FormKamar } from "@/features/kamar/components/FormKamar";
import { buatKamar } from "@/features/kamar/server/kamar-actions";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Tambah Kamar" };

export default async function TambahKamarPage() {
  await requirePermission({ kamar: ["create"] });

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link href="/admin/kamar" className="text-sm text-neutral-600 hover:text-neutral-900">
          ← Kamar
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Tambah kamar</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Kamar baru berstatus Kosong. Foto ditambahkan di langkah berikutnya.
        </p>
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white p-6">
        <FormKamar action={buatKamar} batalHref="/admin/kamar" />
      </div>
    </div>
  );
}
