import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Chip } from "@/components/ui/Chip";
import { FormUbahStatus } from "@/features/komplain/components/FormUbahStatus";
import { IsiKomplain, RiwayatStatus } from "@/features/komplain/components/RincianKomplain";
import { JENIS_KOMPLAIN_LABEL, NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "@/features/komplain/schemas/komplain-schema";
import { ambilDetailKomplainAdmin } from "@/features/komplain/server/komplain-queries";
import { formatWaktu } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const komplain = await ambilDetailKomplainAdmin((await params).id);
  return { title: komplain ? komplain.judul : "Komplain" };
}

const tautan =
  "font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export default async function DetailKomplainAdminPage({ params }: Props) {
  await requirePermission({ komplain: ["update-status"] });
  const komplain = await ambilDetailKomplainAdmin((await params).id);
  if (!komplain) notFound();

  const penghuniId = komplain.pelapor.penghuni?.id;

  return (
    <div className="flex flex-col gap-6">
      <div className="kepala-admin flex flex-col gap-2">
        <Link
          href="/admin/komplain"
          className="inline-flex min-h-11 items-center self-start text-sm text-redup hover:text-tinta focus-visible:outline-2 focus-visible:outline-brand"
        >
          Semua komplain
        </Link>
        <h1 className="text-[26px] leading-8 break-words">{komplain.judul}</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Chip nada={NADA_KOMPLAIN[komplain.status]}>{STATUS_KOMPLAIN_LABEL[komplain.status]}</Chip>
          <span className="text-sm text-redup">Masuk {formatWaktu(komplain.createdAt)}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="flex flex-col gap-6">
          <dl className="grid gap-4 rounded-[20px] border border-garis bg-permukaan p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-redup">Tempat</dt>
              <dd className="mt-0.5">
                {komplain.jenis === "KAMAR" && komplain.kamar ? (
                  <Link href={`/admin/kamar/${komplain.kamar.slug}`} className={tautan}>
                    Kamar {komplain.kamar.nomor}
                  </Link>
                ) : (
                  <span className="font-semibold">{JENIS_KOMPLAIN_LABEL[komplain.jenis]}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-redup">Pelapor</dt>
              <dd className="mt-0.5">
                {penghuniId ? (
                  <Link href={`/admin/penghuni/${penghuniId}`} className={tautan}>
                    {komplain.pelapor.name}
                  </Link>
                ) : (
                  <span className="font-semibold">{komplain.pelapor.name}</span>
                )}
              </dd>
            </div>
          </dl>
          <IsiKomplain komplain={komplain} />
        </div>

        <section
          aria-labelledby="status-judul"
          className="flex flex-col gap-4 rounded-[20px] border border-garis bg-permukaan p-5"
        >
          <h2 id="status-judul" className="font-display text-xl">
            Status penanganan
          </h2>
          <FormUbahStatus komplainId={komplain.id} status={komplain.status} />
        </section>
      </div>

      <RiwayatStatus riwayat={komplain.riwayat} />
    </div>
  );
}
