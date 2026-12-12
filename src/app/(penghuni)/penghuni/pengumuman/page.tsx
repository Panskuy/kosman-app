import type { Metadata } from "next";

import { HalamanPenghuni } from "@/components/shared/HalamanPenghuni";
import { DaftarPengumuman } from "@/features/pengumuman/components/DaftarPengumuman";
import { ambilPengumuman } from "@/features/pengumuman/server/pengumuman-queries";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Pengumuman" };

export default async function PenghuniPengumumanPage() {
  await requireRole("penghuni");
  const pengumuman = await ambilPengumuman();

  return (
    <HalamanPenghuni
      judul="Pengumuman"
      keterangan="Kabar terbaru dari pengelola kos."
      kembali={{ href: "/penghuni/beranda", label: "Kembali ke beranda" }}
    >
      {pengumuman.length === 0 ? (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          Belum ada pengumuman dari pengelola kos. Pengumuman baru muncul di sini dan di beranda.
        </p>
      ) : (
        <DaftarPengumuman pengumuman={pengumuman} bertanggal />
      )}
    </HalamanPenghuni>
  );
}
