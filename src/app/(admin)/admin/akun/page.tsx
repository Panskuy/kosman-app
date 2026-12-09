import type { Metadata } from "next";

import { ROLE_LABEL } from "@/config/permissions";
import { FormGantiPassword } from "@/features/auth/components/FormGantiPassword";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Akun Saya" };

export default async function AkunSayaPage() {
  const { user, role } = await requireRole("pemilik", "penjaga");

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Akun saya</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {user.name} · {ROLE_LABEL[role]} · {user.email}
        </p>
      </div>
      <section className="flex flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Ganti password</h2>
        <FormGantiPassword />
      </section>
    </div>
  );
}
