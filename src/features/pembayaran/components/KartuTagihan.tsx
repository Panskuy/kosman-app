import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggal } from "@/lib/format";

import { namaBulan } from "../periode";
import { NADA_TAGIHAN, STATUS_TAGIHAN_LABEL } from "../schemas/pembayaran-schema";
import type { TagihanSaya } from "../server/pembayaran-queries";
import { FormUnggahBukti } from "./FormUnggahBukti";

/** Kartu satu tagihan untuk penghuni (DESIGN.md §6.9). */
export function KartuTagihan({ tagihan, hariIni }: { tagihan: TagihanSaya; hariIni: Date }) {
  const judulId = `tagihan-${tagihan.id}`;
  const terakhir = tagihan.pembayaran[0];
  const lewatTempo = tagihan.status === "BELUM_BAYAR" && tagihan.jatuhTempo < hariIni;
  const selisihHari = Math.round((tagihan.jatuhTempo.getTime() - hariIni.getTime()) / 86_400_000);

  return (
    <section
      aria-labelledby={judulId}
      className={cn(
        "flex flex-col gap-3 rounded-[20px] border bg-permukaan p-4 sm:p-5",
        lewatTempo ? "border-2 border-danger" : "border-garis",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={judulId} className="font-display text-xl leading-7">
          Tagihan {namaBulan(tagihan.bulan)} {tagihan.tahun}
        </h2>
        {tagihan.status !== "LUNAS" && (
          <Chip nada={NADA_TAGIHAN[tagihan.status]}>{STATUS_TAGIHAN_LABEL[tagihan.status]}</Chip>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-latar p-4">
        <div>
        <p className="font-display text-[34px] leading-10 tabular-nums">{formatRupiah(tagihan.nominal)}</p>
        <p className="mt-1 text-sm text-redup">
          Jatuh tempo {formatTanggal(tagihan.jatuhTempo)}
          {tagihan.status === "BELUM_BAYAR" && (
            <span className={cn("font-semibold", lewatTempo ? "text-danger" : "text-tinta")}>
              {" · "}
              {lewatTempo ? `lewat ${-selisihHari} hari` : selisihHari === 0 ? "hari ini" : `${selisihHari} hari lagi`}
            </span>
          )}
        </p>
        </div>
        {/* Cap seperti di kuitansi. */}
        {tagihan.status === "LUNAS" && (
          <span className="-rotate-6 rounded-[10px] border-[3px] border-double border-ok px-4 py-1 font-display text-2xl tracking-wide text-ok">
            {STATUS_TAGIHAN_LABEL[tagihan.status]}
          </span>
        )}
      </div>

      {tagihan.status === "BELUM_BAYAR" && (
        <>
          {terakhir?.status === "DITOLAK" && (
            <p className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
              Bukti sebelumnya ditolak pemilik
              {terakhir.alasanPenolakan ? `: ${terakhir.alasanPenolakan}` : "."} Kirim ulang bukti yang benar.
            </p>
          )}
          <FormUnggahBukti tagihanId={tagihan.id} />
        </>
      )}

      {tagihan.status === "MENUNGGU_VERIFIKASI" && (
        <p className="text-sm">
          Bukti sudah dikirim{terakhir ? ` ${formatTanggal(terakhir.createdAt)}` : ""}, menunggu pemeriksaan pemilik.
        </p>
      )}

      {tagihan.status === "LUNAS" && (
        <p className="text-sm">
          Lunas
          {terakhir?.diverifikasiPada ? `, diverifikasi ${formatTanggal(terakhir.diverifikasiPada)}` : ""}.
        </p>
      )}
    </section>
  );
}
