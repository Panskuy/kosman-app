import { GaleriFoto } from "@/components/shared/LihatFoto";
import { Chip } from "@/components/ui/Chip";
import { formatWaktu } from "@/lib/format";

import { NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "../schemas/komplain-schema";
import type { DetailKomplain } from "../server/komplain-queries";

/** Deskripsi dan foto komplain. Dipakai halaman detail penghuni dan admin. */
export function IsiKomplain({ komplain }: { komplain: Pick<DetailKomplain, "deskripsi" | "foto" | "judul"> }) {
  return (
    <section aria-labelledby="isi-judul" className="flex flex-col gap-4 rounded-[14px] border border-garis bg-permukaan p-5">
      <h2 id="isi-judul" className="sr-only">
        Isi komplain
      </h2>
      <p className="whitespace-pre-line break-words">{komplain.deskripsi}</p>
      {komplain.foto.length > 0 ? (
        <GaleriFoto
          judul={`Foto komplain "${komplain.judul}"`}
          foto={komplain.foto.map((f, i) => ({ url: f.url, alt: `Foto ${i + 1} komplain "${komplain.judul}"` }))}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3"
        />
      ) : (
        <p className="text-sm text-redup">Tanpa foto.</p>
      )}
    </section>
  );
}

/** Riwayat status, urut dari yang pertama. Catatan petugas ikut tampil untuk penghuni. */
export function RiwayatStatus({ riwayat }: { riwayat: DetailKomplain["riwayat"] }) {
  return (
    <section aria-labelledby="riwayat-judul" className="flex flex-col gap-3">
      <h2 id="riwayat-judul" className="font-display text-xl">
        Riwayat penanganan
      </h2>
      <ol className="flex flex-col divide-y divide-garis rounded-[14px] border border-garis bg-permukaan">
        {riwayat.map((r) => (
          <li key={r.id} className="flex flex-col gap-1.5 p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Chip nada={NADA_KOMPLAIN[r.status]}>{STATUS_KOMPLAIN_LABEL[r.status]}</Chip>
              <span className="text-sm text-redup">
                {formatWaktu(r.createdAt)} · {r.oleh.name}
              </span>
            </div>
            {r.catatan && <p className="text-sm whitespace-pre-line break-words">{r.catatan}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
