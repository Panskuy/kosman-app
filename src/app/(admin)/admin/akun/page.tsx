import type { Metadata } from "next";

import { ROLE_LABEL } from "@/config/permissions";
import { FormGantiPassword } from "@/features/auth/components/FormGantiPassword";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Akun Saya" };

export default async function AkunSayaPage() {
  const { user, role } = await requireRole("pemilik", "penjaga");

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="kepala-admin">
        <h1 className="text-[30px] leading-9">Akun saya</h1>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-[20px] border border-garis bg-permukaan p-5 text-sm">
        <dt className="text-redup">Nama</dt>
        <dd className="min-w-0 font-semibold break-words">{user.name}</dd>
        <dt className="text-redup">Peran</dt>
        <dd>{ROLE_LABEL[role]}</dd>
        <dt className="text-redup">Email</dt>
        <dd className="min-w-0 break-all">{user.email}</dd>
      </dl>

      <section
        aria-labelledby="ganti-password-judul"
        className="flex flex-col gap-4 rounded-[20px] border border-garis bg-permukaan p-5"
      >
        <div>
          <h2 id="ganti-password-judul" className="font-display text-xl">
            Ganti password
          </h2>
          <p className="mt-1 text-sm text-redup">
            Setelah diganti, akun ini otomatis keluar dari perangkat lain.
          </p>
        </div>
        <FormGantiPassword />
      </section>
    </div>
  );
}
