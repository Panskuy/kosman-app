import type { Metadata } from "next";
import Link from "next/link";

import { FormBuatAkun } from "@/features/auth/components/FormBuatAkun";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Buat Akun" };

export default async function BuatAkunPage() {
  await requirePermission({ user: ["create"] });

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <Link href="/admin/pengguna" className="text-sm text-neutral-600 hover:text-neutral-900">
          ← Akun Pengguna
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Buat akun</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Data penghuni seperti KTP, nomor HP, dan kamar diisi nanti di menu Penghuni.
        </p>
      </div>
      <div className="rounded-lg border border-neutral-200 bg-white p-6">
        <FormBuatAkun />
      </div>
    </div>
  );
}
