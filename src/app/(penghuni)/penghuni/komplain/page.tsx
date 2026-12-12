import type { Metadata } from "next";
import Link from "next/link";

import { HalamanPenghuni } from "@/components/shared/HalamanPenghuni";
import { Ikon } from "@/components/shared/Ikon";
import { buttonStyles } from "@/components/ui/Button";
import { DaftarKomplainSaya } from "@/features/komplain/components/DaftarKomplainSaya";
import { STATUS_KOMPLAIN_LABEL } from "@/features/komplain/schemas/komplain-schema";
import { ambilKomplainSaya } from "@/features/komplain/server/komplain-queries";

export const metadata: Metadata = { title: "Komplain" };

const RINGKASAN = [
  { status: "DITERIMA", ikon: "masuk", warna: "bg-netral-soft text-netral" },
  { status: "DIPROSES", ikon: "alat", warna: "bg-warn-soft text-warn" },
  { status: "SELESAI", ikon: "centang", warna: "bg-ok-soft text-ok" },
] as const;

export default async function KomplainPenghuniPage() {
  const komplain = await ambilKomplainSaya();
  const aktif = komplain.filter((k) => k.status !== "SELESAI");
  const selesai = komplain.filter((k) => k.status === "SELESAI");

  return (
    <HalamanPenghuni
      judul="Komplain"
      keterangan="Laporkan fasilitas kamar yang rusak atau masalah di area bersama."
      aksi={
        <Link
          href="/penghuni/komplain/baru"
          className={buttonStyles({ variant: "secondary", className: "border-transparent focus-visible:outline-white" })}
        >
          Buat komplain baru
        </Link>
      }
    >
      {komplain.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border border-garis bg-permukaan px-5 py-10 text-center">
          <Ikon nama="alat" />
          <p className="font-display text-xl">Belum ada komplain</p>
          <p className="max-w-sm text-redup">
            Kalau ada fasilitas yang rusak, laporkan lewat tombol Buat komplain baru, lalu pantau penanganannya di sini.
          </p>
        </div>
      ) : (
        <>
          <dl className="urut grid grid-cols-3 gap-2 rounded-[20px] border border-garis bg-permukaan p-3">
            {RINGKASAN.map((r) => (
              <div key={r.status} className="flex flex-col items-center gap-1 rounded-[14px] bg-latar px-2 py-3 text-center">
                <Ikon nama={r.ikon} className={r.warna} />
                <dt className="order-last text-[13px] leading-[19px] text-redup">{STATUS_KOMPLAIN_LABEL[r.status]}</dt>
                <dd className="font-display text-[28px] leading-8 tabular-nums">
                  {komplain.filter((k) => k.status === r.status).length}
                </dd>
              </div>
            ))}
          </dl>

          {aktif.length > 0 && (
            <section aria-labelledby="ditangani" className="flex flex-col gap-3">
              <h2 id="ditangani" className="font-display text-xl">
                Sedang ditangani
              </h2>
              <DaftarKomplainSaya komplain={aktif} />
            </section>
          )}
          {selesai.length > 0 && (
            <section aria-labelledby="selesai" className="flex flex-col gap-3">
              <h2 id="selesai" className="font-display text-xl">
                Sudah selesai
              </h2>
              <DaftarKomplainSaya komplain={selesai} />
            </section>
          )}
        </>
      )}
    </HalamanPenghuni>
  );
}
