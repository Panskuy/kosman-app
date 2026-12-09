import type { Metadata } from "next";

import { DaftarPengumuman } from "@/features/pengumuman/components/DaftarPengumuman";
import { FormPengumuman } from "@/features/pengumuman/components/FormPengumuman";
import { ambilPengumuman, BATAS_DAFTAR_PENGUMUMAN } from "@/features/pengumuman/server/pengumuman-queries";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Pengumuman" };

export default async function AdminPengumumanPage() {
  await requirePermission({ pengumuman: ["create"] });
  const pengumuman = await ambilPengumuman();

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div>
        <h1 className="text-[30px] leading-9">Pengumuman</h1>
        <p className="mt-1 text-sm text-redup">
          Pengumuman tampil di beranda semua penghuni, misalnya jadwal pemadaman, perbaikan, atau aturan baru.
        </p>
      </div>

      <section aria-labelledby="tulis-judul" className="flex flex-col gap-3">
        <h2 id="tulis-judul" className="font-display text-xl">
          Tulis pengumuman
        </h2>
        <FormPengumuman />
      </section>

      <section aria-labelledby="terbit-judul" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="terbit-judul" className="font-display text-xl">
            Sudah diterbitkan
          </h2>
          {pengumuman.length >= BATAS_DAFTAR_PENGUMUMAN && (
            <p className="text-sm text-redup">{BATAS_DAFTAR_PENGUMUMAN} pengumuman terbaru</p>
          )}
        </div>
        {pengumuman.length === 0 ? (
          <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
            Belum ada pengumuman. Pengumuman pertama yang kamu terbitkan muncul di sini.
          </p>
        ) : (
          <DaftarPengumuman pengumuman={pengumuman} />
        )}
      </section>
    </div>
  );
}
