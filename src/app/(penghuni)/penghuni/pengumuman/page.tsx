import type { Metadata } from "next";
import Link from "next/link";

import { DaftarPengumuman } from "@/features/pengumuman/components/DaftarPengumuman";
import { ambilPengumuman } from "@/features/pengumuman/server/pengumuman-queries";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Pengumuman" };

export default async function PenghuniPengumumanPage() {
  await requireRole("penghuni");
  const pengumuman = await ambilPengumuman();

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/penghuni/beranda"
        className="inline-flex min-h-11 items-center self-start font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Kembali ke beranda
      </Link>
      <h1 className="text-[26px] leading-8">Pengumuman</h1>
      {pengumuman.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Belum ada pengumuman dari pengelola kos. Pengumuman baru muncul di sini dan di beranda.
        </p>
      ) : (
        <DaftarPengumuman pengumuman={pengumuman} />
      )}
    </div>
  );
}
