import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { cn } from "@/lib/cn";

import type { BarisTindakan, JenisTindakan } from "../rekap";

// DESIGN.md §6.6: angka berwarna sesuai jenis. Bukti bayar memakai warn seperti booking:
// keduanya menunggu keputusan pemilik, belum ada yang bermasalah.
const WARNA_ANGKA: Record<JenisTindakan, string> = {
  bukti: "text-warn",
  komplain: "text-danger",
  tagihan: "text-danger",
};

/**
 * Titik fokus dashboard: pekerjaan yang menunggu, satu baris per jenis, paling lama menunggu di atas.
 * Semua tombol sekunder; satu-satunya tombol utama nanti "Verifikasi DP" (modul booking 1.4.1).
 */
export function PanelPerluTindakan({ baris }: { baris: BarisTindakan[] }) {
  const total = baris.reduce((n, b) => n + b.jumlah, 0);

  return (
    <section aria-labelledby="tindakan-judul" className="rounded-[14px] border border-garis bg-permukaan">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-garis px-4 py-3.5 sm:px-5">
        <h2 id="tindakan-judul" className="font-display text-lg leading-6">
          Perlu tindakan
        </h2>
        {total > 0 && (
          <span className="rounded-md bg-tinta px-2 py-px text-xs leading-4 font-semibold text-permukaan tabular-nums">
            {total}
            <span className="sr-only"> pekerjaan</span>
          </span>
        )}
        {baris.length > 1 && <p className="text-xs text-redup sm:ml-auto">Urut dari yang paling lama menunggu</p>}
      </div>

      {baris.length === 0 ? (
        <p className="px-4 py-4 text-sm sm:px-5">Semua beres. Tidak ada yang menunggu tindakan.</p>
      ) : (
        <ul className="divide-y divide-garis">
          {baris.map((b) => (
            <li
              key={b.jenis}
              className="grid grid-cols-[2.25rem_1fr] items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[2.25rem_1fr_auto_150px] sm:gap-x-4 sm:px-5"
            >
              <span
                aria-hidden
                className={cn("text-center font-display text-[22px] leading-7 tabular-nums", WARNA_ANGKA[b.jenis])}
              >
                {b.jumlah}
              </span>
              <div className="min-w-0">
                <p className="font-semibold">
                  <span className="sr-only">{b.jumlah} </span>
                  {b.judul}
                </p>
                <p className="line-clamp-2 text-sm break-words text-redup">{b.meta}</p>
              </div>
              {b.kamar.length > 0 ? (
                <div className="col-start-2 flex flex-wrap items-center gap-1.5 sm:col-start-auto sm:justify-end">
                  {b.kamar.map((nomor) => (
                    <PelatKamar key={nomor} nomor={nomor} />
                  ))}
                  {b.kamarLainnya > 0 && <span className="text-sm text-redup">+{b.kamarLainnya} kamar</span>}
                </div>
              ) : (
                <span className="hidden sm:block" />
              )}
              <Link
                href={b.href}
                className={buttonStyles({
                  variant: "secondary",
                  className: "col-start-2 justify-self-start sm:col-start-auto sm:justify-self-end",
                })}
              >
                {b.tombol}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
