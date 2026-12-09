import type { Metadata } from "next";
import Link from "next/link";

import { gayaTautan } from "@/components/ui/tautan";
import { FormBuatAkun } from "@/features/auth/components/FormBuatAkun";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Buat Akun" };

export default async function BuatAkunPage() {
  await requirePermission({ user: ["create"] });

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <Link href="/admin/pengguna" className={gayaTautan}>
          Kembali ke Akun Pengguna
        </Link>
        <h1 className="text-[30px] leading-9">Buat akun</h1>
        <p className="mt-1 text-sm text-redup">
          Data penghuni seperti KTP, nomor HP, dan kamar diisi nanti di menu Penghuni.
        </p>
      </div>
      <div className="rounded-[14px] border border-garis bg-permukaan p-4 sm:p-6">
        <FormBuatAkun />
      </div>
    </div>
  );
}
