import type { Metadata } from "next";
import Link from "next/link";

import { FormGantiPassword } from "@/features/auth/components/FormGantiPassword";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Profil" };

// TODO(FE, area penghuni): pindahkan ke kerangka menu penghuni setelah dibuat.
export default async function ProfilPenghuniPage() {
  const { user } = await requireRole("penghuni");

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-10">
      <div>
        <Link href="/penghuni/beranda" className="text-sm text-neutral-600 hover:text-neutral-900">
          ← Beranda
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Profil</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {user.name} · {user.email}
        </p>
      </div>
      <section className="flex flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Ganti password</h2>
        <FormGantiPassword />
      </section>
    </main>
  );
}
