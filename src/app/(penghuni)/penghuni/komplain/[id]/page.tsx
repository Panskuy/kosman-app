import type { Metadata } from "next";
import { HalamanPenghuni } from "@/components/shared/HalamanPenghuni";
import { SegarkanSaatKembali } from "@/components/shared/SegarkanSaatKembali";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonStyles } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { keteranganTempat } from "@/features/komplain/components/DaftarKomplainSaya";
import { PercakapanKomplain } from "@/features/komplain/components/PercakapanKomplain";
import { TahapKomplain } from "@/features/komplain/components/RincianKomplain";
import { NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "@/features/komplain/schemas/komplain-schema";
import { ambilDetailKomplainSaya } from "@/features/komplain/server/komplain-queries";
import { formatWaktu } from "@/lib/format";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ baru?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const komplain = await ambilDetailKomplainSaya((await params).id);
  return { title: komplain ? komplain.judul : "Komplain" };
}

const LANGKAH_BERIKUTNYA = {
  DITERIMA: "Komplain sudah masuk. Pemilik atau penjaga kos akan menindaklanjutinya.",
  DIPROSES: "Komplain sedang ditangani petugas.",
  SELESAI: "Komplain sudah selesai ditangani.",
} as const;

export default async function DetailKomplainPenghuniPage({ params, searchParams }: Props) {
  const [{ id }, { baru }] = await Promise.all([params, searchParams]);
  const komplain = await ambilDetailKomplainSaya(id);
  if (!komplain) notFound();

  return (
    <HalamanPenghuni
      judul={komplain.judul}
      kembali={{ href: "/penghuni/komplain", label: "Semua komplain" }}
      keterangan={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Chip nada={NADA_KOMPLAIN[komplain.status]}>{STATUS_KOMPLAIN_LABEL[komplain.status]}</Chip>
          <span className="text-sm">
            {keteranganTempat(komplain)} · dikirim {formatWaktu(komplain.createdAt)}
          </span>
        </div>
      }
    >
      {/* Status Selesai tidak berubah lagi, jadi hanya yang masih berjalan yang diambil ulang. */}
      {komplain.status !== "SELESAI" && <SegarkanSaatKembali />}

      <div className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-5">
        <TahapKomplain status={komplain.status} riwayat={komplain.riwayat} />
        {baru === "1" ? (
          <p role="status" className="mt-4 rounded-[14px] bg-ok-soft p-3 text-center text-sm text-ok">
            Komplain terkirim. Perubahan status penanganannya akan tampil di halaman ini.
          </p>
        ) : (
          <p className="mt-4 border-t border-dashed border-garis-input pt-3 text-center text-sm">
            {LANGKAH_BERIKUTNYA[komplain.status]}
          </p>
        )}
      </div>

      <PercakapanKomplain komplain={komplain} />

      {komplain.status === "SELESAI" && (
        <div className="flex flex-col gap-3 rounded-[20px] bg-segmen p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <p>Masalahnya muncul lagi atau ada kerusakan lain?</p>
          <Link href="/penghuni/komplain/baru" className={buttonStyles({ variant: "secondary", className: "shrink-0" })}>
            Buat komplain baru
          </Link>
        </div>
      )}
    </HalamanPenghuni>
  );
}
