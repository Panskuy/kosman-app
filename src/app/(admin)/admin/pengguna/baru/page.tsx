import type { Metadata } from "next";
import Link from "next/link";

import { gayaTautan, gayaTautanKalimat } from "@/components/ui/tautan";
import { FormBuatAkun } from "@/features/auth/components/FormBuatAkun";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Buat Akun Penjaga" };

export default async function BuatAkunPage() {
  await requirePermission({ user: ["create"] });

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="kepala-admin">
        <Link href="/admin/pengguna" className={gayaTautan}>
          Kembali ke Akun Pengguna
        </Link>
        <h1 className="text-[30px] leading-9">Buat akun penjaga</h1>
        <p className="mt-1 text-sm text-redup">
          Penjaga bisa mengelola komplain, mengubah status kamar, dan melihat dashboard, tanpa akses foto KTP. Akun
          penghuni dibuat dari menu{" "}
          <Link href="/admin/penghuni/baru" className={gayaTautanKalimat}>
            Penghuni
          </Link>{" "}
          bersama data huniannya.
        </p>
      </div>
      <div className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
        <FormBuatAkun />
      </div>
    </div>
  );
}
