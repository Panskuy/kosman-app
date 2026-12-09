import type { Metadata } from "next";

import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Beranda" };

// TODO(FE, 1.4.2): ganti dengan beranda penghuni (tagihan, pengumuman, komplain).
export default async function PenghuniBerandaPage() {
  const { user } = await requireRole("penghuni");

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-12">
      <h1 className="text-2xl font-semibold">Halo, {user.name}</h1>
      <p className="text-neutral-600">Beranda penghuni belum dibuat.</p>
      <div>
        <LogoutButton />
      </div>
    </main>
  );
}
