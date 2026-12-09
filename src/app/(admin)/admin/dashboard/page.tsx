import type { Metadata } from "next";

import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Dashboard Kamar" };

// TODO(FE, 1.4.8): ganti isi dengan dashboard kamar.
export default async function AdminDashboardPage() {
  await requirePermission({ dashboard: ["read"] });

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard Kamar</h1>
      <p className="mt-2 text-neutral-600">
        Halaman ini belum dibuat. Nanti berisi status semua kamar, penghuni, status pembayaran bulan
        berjalan, dan penanda kamar yang punya komplain aktif (WBS 1.4.8).
      </p>
    </div>
  );
}
