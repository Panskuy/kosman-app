import { Ikon } from "@/components/shared/Ikon";
import { GaleriFoto } from "@/components/shared/LihatFoto";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { formatWaktu } from "@/lib/format";

import { NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "../schemas/komplain-schema";
import type { DetailKomplain } from "../server/komplain-queries";

/** Deskripsi dan foto komplain. Dipakai halaman detail admin. */
export function IsiKomplain({ komplain }: { komplain: Pick<DetailKomplain, "deskripsi" | "foto" | "judul"> }) {
  return (
    <section aria-labelledby="isi-judul" className="flex flex-col gap-4 rounded-[20px] border border-garis bg-permukaan p-5">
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

const TAHAP = [
  { status: "DITERIMA", ikon: "masuk" },
  { status: "DIPROSES", ikon: "alat" },
  { status: "SELESAI", ikon: "centang" },
] as const;

/** Posisi komplain di tiga tahap penanganan, beserta waktu tiap tahap dicapai. */
export function TahapKomplain({
  status,
  riwayat,
}: {
  status: DetailKomplain["status"];
  riwayat: DetailKomplain["riwayat"];
}) {
  const posisi = TAHAP.findIndex((t) => t.status === status);
  return (
    <ol aria-label="Tahap penanganan" className="grid grid-cols-3">
      {TAHAP.map((t, i) => {
        const lewat = i <= posisi;
        const waktu = riwayat.find((r) => r.status === t.status)?.createdAt;
        return (
          <li key={t.status} aria-current={i === posisi ? "step" : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
            {/* Garis penghubung ke tahap sebelumnya. */}
            {i > 0 && (
              <span
                aria-hidden="true"
                className={cn("absolute top-[18px] right-1/2 h-1 w-full", lewat ? "bg-brand" : "bg-segmen")}
              />
            )}
            <Ikon nama={t.ikon} className={cn("relative", lewat ? "bg-brand text-white" : "bg-segmen text-redup")} />
            <span className={cn("text-sm", lewat ? "font-semibold" : "text-redup")}>
              {STATUS_KOMPLAIN_LABEL[t.status]}
              <span className="sr-only">{lewat ? ", sudah dilalui" : ", belum"}</span>
            </span>
            {waktu && <span className="text-xs leading-4 text-redup">{formatWaktu(waktu)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Riwayat status, urut dari yang pertama. Dipakai halaman detail admin. */
export function RiwayatStatus({ riwayat }: { riwayat: DetailKomplain["riwayat"] }) {
  return (
    <section aria-labelledby="riwayat-judul" className="flex flex-col gap-3">
      <h2 id="riwayat-judul" className="font-display text-xl">
        Riwayat penanganan
      </h2>
      <ol className="flex flex-col divide-y divide-garis rounded-[20px] border border-garis bg-permukaan">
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
