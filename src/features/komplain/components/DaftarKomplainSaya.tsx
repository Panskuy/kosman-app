import Link from "next/link";

import { Chip } from "@/components/ui/Chip";
import { formatTanggal } from "@/lib/format";

import { JENIS_KOMPLAIN_LABEL, NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "../schemas/komplain-schema";
import type { KomplainRingkas } from "../server/komplain-queries";

export function keteranganTempat(k: Pick<KomplainRingkas, "jenis" | "kamar">) {
  return k.jenis === "KAMAR" && k.kamar ? `Kamar ${k.kamar.nomor}` : JENIS_KOMPLAIN_LABEL[k.jenis];
}

/** Daftar komplain milik penghuni. Seluruh baris adalah tautan ke detailnya. */
export function DaftarKomplainSaya({ komplain }: { komplain: KomplainRingkas[] }) {
  return (
    <ul className="flex flex-col divide-y divide-garis rounded-[14px] border border-garis bg-permukaan">
      {komplain.map((k) => (
        <li key={k.id}>
          <Link
            href={`/penghuni/komplain/${k.id}`}
            className="flex flex-col gap-1.5 p-4 transition-colors duration-150 hover:bg-segmen focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          >
            <span className="flex flex-wrap items-start justify-between gap-2">
              <span className="font-semibold break-words">{k.judul}</span>
              <Chip nada={NADA_KOMPLAIN[k.status]}>{STATUS_KOMPLAIN_LABEL[k.status]}</Chip>
            </span>
            <span className="text-sm text-redup">
              {keteranganTempat(k)} · dikirim {formatTanggal(k.createdAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
