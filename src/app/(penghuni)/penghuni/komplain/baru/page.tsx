import type { Metadata } from "next";
import Link from "next/link";

import { FormKomplain } from "@/features/komplain/components/FormKomplain";
import { ambilHunianPelapor } from "@/features/komplain/server/komplain-queries";

export const metadata: Metadata = { title: "Buat komplain" };

export default async function BuatKomplainPage() {
  const hunian = await ambilHunianPelapor();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/penghuni/komplain"
          className="inline-flex min-h-11 items-center text-sm text-redup hover:text-tinta focus-visible:outline-2 focus-visible:outline-brand"
        >
          Kembali ke daftar komplain
        </Link>
        <h1 className="text-[30px] leading-9">Buat komplain</h1>
      </div>

      {hunian.aktif ? (
        <section className="rounded-[14px] border border-garis bg-permukaan p-5">
          <FormKomplain kamarNomor={hunian.kamarNomor} />
        </section>
      ) : (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Akun kamu belum tercatat sebagai penghuni aktif, jadi belum bisa membuat komplain. Hubungi pemilik kos.
        </p>
      )}
    </div>
  );
}
