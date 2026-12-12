import { GaleriFoto } from "@/components/shared/LihatFoto";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { formatWaktu } from "@/lib/format";

import { NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "../schemas/komplain-schema";
import type { DetailKomplain } from "../server/komplain-queries";

type Props = { komplain: Pick<DetailKomplain, "judul" | "deskripsi" | "foto" | "createdAt" | "riwayat"> };

/** Keluhan penghuni dan tanggapan pengelola sebagai percakapan: milik sendiri di kanan, pengelola di kiri. */
export function PercakapanKomplain({ komplain }: Props) {
  // Status hanya bergerak maju, jadi "Diterima" adalah catatan saat penghuni mengirim; sisanya dari pengelola.
  const tanggapan = komplain.riwayat.filter((r) => r.status !== "DITERIMA");

  return (
    <section aria-labelledby="riwayat-judul" className="flex flex-col gap-3">
      <h2 id="riwayat-judul" className="font-display text-xl">
        Riwayat penanganan
      </h2>

      <ol className="urut flex flex-col gap-4">
        <li className="flex flex-col items-end gap-1.5">
          <div className="flex max-w-[85%] min-w-0 flex-col gap-3 rounded-[20px] rounded-br-[4px] bg-brand p-4 text-white">
            <p className="break-words whitespace-pre-line">{komplain.deskripsi}</p>
            {komplain.foto.length > 0 && (
              <GaleriFoto
                judul={`Foto komplain "${komplain.judul}"`}
                foto={komplain.foto.map((f, i) => ({ url: f.url, alt: `Foto ${i + 1} komplain "${komplain.judul}"` }))}
                className="grid w-64 max-w-full grid-cols-2 gap-2 sm:w-80"
              />
            )}
          </div>
          <p className="text-[13px] leading-[19px] text-redup">
            Kamu · {formatWaktu(komplain.createdAt)}
            {komplain.foto.length === 0 && " · tanpa foto"}
          </p>
        </li>

        {tanggapan.map((r) => (
          <li key={r.id} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-kuningan font-display text-lg text-tinta"
            >
              {r.oleh.name.charAt(0).toUpperCase()}
            </span>
            <div className="flex max-w-[85%] min-w-0 flex-col gap-1.5">
              <div
                className={cn(
                  "flex flex-col items-start gap-2 rounded-[20px] rounded-tl-[4px] border bg-permukaan p-4",
                  r.status === "SELESAI" ? "border-ok" : "border-garis",
                )}
              >
                <Chip nada={NADA_KOMPLAIN[r.status]}>{STATUS_KOMPLAIN_LABEL[r.status]}</Chip>
                <p className="break-words whitespace-pre-line">
                  {r.catatan || `Status diubah menjadi ${STATUS_KOMPLAIN_LABEL[r.status]}.`}
                </p>
              </div>
              <p className="text-[13px] leading-[19px] text-redup">
                {r.oleh.name} · {formatWaktu(r.createdAt)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
