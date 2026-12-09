import type { Metadata } from "next";

import { FormGantiPassword } from "@/features/auth/components/FormGantiPassword";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPenghuniPage() {
  const { user } = await requireRole("penghuni");

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-[30px] leading-9">Profil</h1>
        <p className="mt-1 text-sm text-redup">
          {user.name} · {user.email}
        </p>
      </div>
      <section className="flex flex-col gap-4 rounded-[14px] border border-garis bg-permukaan p-5">
        <h2 className="font-display text-xl">Ganti password</h2>
        <FormGantiPassword />
      </section>
      <section className="flex flex-col items-start gap-3 rounded-[14px] border border-garis bg-permukaan p-5">
        <h2 className="font-display text-xl">Keluar dari akun</h2>
        <p className="text-sm text-redup">Keluar dari perangkat ini. Kamu perlu masuk lagi untuk membuka tagihan.</p>
        <LogoutButton />
      </section>
    </div>
  );
}
