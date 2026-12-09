import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { DaftarKomplainSaya } from "@/features/komplain/components/DaftarKomplainSaya";
import { ambilKomplainSaya } from "@/features/komplain/server/komplain-queries";

export const metadata: Metadata = { title: "Komplain" };

export default async function KomplainPenghuniPage() {
  const komplain = await ambilKomplainSaya();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-9">Komplain</h1>
          <p className="mt-1 text-sm text-redup">Laporkan fasilitas kamar yang rusak atau masalah di area bersama.</p>
        </div>
        <Link href="/penghuni/komplain/baru" className={buttonStyles({ variant: "secondary" })}>
          Buat komplain baru
        </Link>
      </div>

      {komplain.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Belum ada komplain. Kalau ada fasilitas yang rusak, laporkan lewat tombol Buat komplain baru, lalu pantau
          penanganannya di sini.
        </p>
      ) : (
        <DaftarKomplainSaya komplain={komplain} />
      )}
    </div>
  );
}
