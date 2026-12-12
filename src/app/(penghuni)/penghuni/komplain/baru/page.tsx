import type { Metadata } from "next";

import { HalamanPenghuni } from "@/components/shared/HalamanPenghuni";
import { FormKomplain } from "@/features/komplain/components/FormKomplain";
import { ambilHunianPelapor } from "@/features/komplain/server/komplain-queries";

export const metadata: Metadata = { title: "Buat komplain" };

export default async function BuatKomplainPage() {
  const hunian = await ambilHunianPelapor();

  return (
    <HalamanPenghuni
      judul="Buat komplain"
      keterangan="Laporkan kerusakan atau gangguan supaya bisa ditangani pengelola kos."
      kembali={{ href: "/penghuni/komplain", label: "Kembali ke daftar komplain" }}
    >
      {hunian.aktif ? (
        <section className="rounded-[20px] border border-garis bg-permukaan p-5 sm:p-8">
          <FormKomplain kamarNomor={hunian.kamarNomor} />
        </section>
      ) : (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          Akun kamu belum tercatat sebagai penghuni aktif, jadi belum bisa membuat komplain. Hubungi pemilik kos.
        </p>
      )}
    </HalamanPenghuni>
  );
}
