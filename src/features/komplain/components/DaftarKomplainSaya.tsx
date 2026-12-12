import Link from "next/link";

import { Panah } from "@/components/shared/Panah";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { formatTanggal } from "@/lib/format";

import { JENIS_KOMPLAIN_LABEL, NADA_KOMPLAIN, STATUS_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "../schemas/komplain-schema";
import type { KomplainRingkas } from "../server/komplain-queries";

export function keteranganTempat(k: Pick<KomplainRingkas, "jenis" | "kamar">) {
  return k.jenis === "KAMAR" && k.kamar ? `Kamar ${k.kamar.nomor}` : JENIS_KOMPLAIN_LABEL[k.jenis];
}

/** Daftar komplain milik penghuni. Seluruh kartu adalah tautan ke detailnya. */
export function DaftarKomplainSaya({ komplain }: { komplain: KomplainRingkas[] }) {
  return (
    <ul className="urut flex flex-col gap-3">
      {komplain.map((k) => (
        <li key={k.id}>
          <Link
            href={`/penghuni/komplain/${k.id}`}
            className="group flex items-center gap-3 rounded-[20px] border border-garis bg-permukaan p-4 transition-colors duration-150 hover:border-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
              <Chip nada={NADA_KOMPLAIN[k.status]}>{STATUS_KOMPLAIN_LABEL[k.status]}</Chip>
              <span className="font-semibold break-words">{k.judul}</span>
              <span className="text-sm text-redup">
                {keteranganTempat(k)} · dikirim {formatTanggal(k.createdAt)}
              </span>
              {/* Tiga tahap; statusnya sudah tertulis di chip. */}
              <span aria-hidden="true" className="mt-1 flex w-full max-w-56 gap-1">
                {STATUS_KOMPLAIN.map((s, i) => (
                  <span
                    key={s}
                    className={cn("h-1.5 flex-1 rounded-full", i <= STATUS_KOMPLAIN.indexOf(k.status) ? "bg-brand" : "bg-segmen")}
                  />
                ))}
              </span>
            </span>
            <Panah />
          </Link>
        </li>
      ))}
    </ul>
  );
}
