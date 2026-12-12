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
    <div className="flex flex-col gap-8">
      <div className="kepala-admin">
        <h1 className="text-[30px] leading-9">Pengumuman</h1>
        <p className="mt-1 text-sm text-redup">
          Pengumuman tampil di beranda semua penghuni, misalnya jadwal pemadaman, perbaikan, atau aturan baru.
        </p>
      </div>

      {/* Layar lebar: tulis di kiri, yang sudah terbit di kanan. */}
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
        <section aria-labelledby="tulis-judul" className="max-w-xl">
          <FormPengumuman />
        </section>

        <section aria-labelledby="terbit-judul" className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="terbit-judul" className="font-display text-xl">
              Sudah diterbitkan
            </h2>
            <p className="text-sm text-redup">
              {pengumuman.length >= BATAS_DAFTAR_PENGUMUMAN
                ? `${BATAS_DAFTAR_PENGUMUMAN} pengumuman terbaru`
                : `${pengumuman.length} pengumuman`}
            </p>
          </div>
          {pengumuman.length === 0 ? (
            <p className="rounded-[20px] border border-dashed border-garis-input p-6 text-center text-sm text-redup">
              Belum ada pengumuman. Pengumuman pertama yang kamu terbitkan muncul di sini.
            </p>
          ) : (
            <DaftarPengumuman pengumuman={pengumuman} bertanggal />
          )}
        </section>
      </div>
    </div>
  );
}
