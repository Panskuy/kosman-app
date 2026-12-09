import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Chip } from "@/components/ui/Chip";
import { keteranganTempat } from "@/features/komplain/components/DaftarKomplainSaya";
import { IsiKomplain, RiwayatStatus } from "@/features/komplain/components/RincianKomplain";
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/penghuni/komplain"
          className="inline-flex min-h-11 items-center self-start text-sm text-redup hover:text-tinta focus-visible:outline-2 focus-visible:outline-brand"
        >
          Semua komplain
        </Link>
        <h1 className="text-[26px] leading-8 break-words">{komplain.judul}</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Chip nada={NADA_KOMPLAIN[komplain.status]}>{STATUS_KOMPLAIN_LABEL[komplain.status]}</Chip>
          <span className="text-sm text-redup">
            {keteranganTempat(komplain)} · dikirim {formatWaktu(komplain.createdAt)}
          </span>
        </div>
      </div>

      {baru === "1" ? (
        <p role="status" className="rounded-[14px] bg-ok-soft p-4 text-ok">
          Komplain terkirim. Perubahan status penanganannya akan tampil di halaman ini.
        </p>
      ) : (
        <p className="text-sm">{LANGKAH_BERIKUTNYA[komplain.status]}</p>
      )}

      <IsiKomplain komplain={komplain} />
      <RiwayatStatus riwayat={komplain.riwayat} />
    </div>
  );
}
