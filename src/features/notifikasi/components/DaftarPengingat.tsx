import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";

import type { PengingatSaya } from "../server/notifikasi-queries";
import { TombolTutupPengingat } from "./TombolTutupPengingat";

/**
 * Pengingat tagihan H-3 di atas beranda penghuni. Warna peringatan (kuning) karena
 * belum terlambat; tagihan yang sudah lewat tempo ditandai merah di kartu tagihan.
 */
export function DaftarPengingat({ pengingat }: { pengingat: PengingatSaya[] }) {
  if (pengingat.length === 0) return null;
  return (
    <section aria-label="Pengingat tagihan" className="flex flex-col gap-2">
      {pengingat.map((p) => (
        <div key={p.id} role="status" className="flex flex-col gap-3 rounded-[14px] bg-warn-soft p-4 text-tinta">
          <div>
            <p className="font-semibold text-warn">{p.judul}</p>
            <p className="mt-1 text-sm">{p.pesan}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {p.tautan && (
              <Link href={p.tautan} className={buttonStyles({ variant: "secondary" })}>
                Buka tagihan
              </Link>
            )}
            <TombolTutupPengingat id={p.id} />
          </div>
        </div>
      ))}
    </section>
  );
}
