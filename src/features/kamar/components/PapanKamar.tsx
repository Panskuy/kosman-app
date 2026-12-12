import type { StatusKamar } from "@prisma/client";
import Link from "next/link";

import { cn } from "@/lib/cn";

import type { PapanKamarItem } from "../server/kamar-queries";

const STATUS: Record<StatusKamar, { label: string; pintu: string; teks: string }> = {
  KOSONG: { label: "Kosong", pintu: "bg-ok-soft border-ok", teks: "text-ok" },
  TERBOOKING: { label: "Dipesan", pintu: "bg-warn-soft border-warn", teks: "text-warn" },
  TERISI: { label: "Terisi", pintu: "bg-netral-soft border-garis-input", teks: "text-netral" },
};

/** Satu pintu lengkung; kamar kosong tampak sedikit terbuka. */
function Pintu({ nomor, status }: { nomor: string; status: StatusKamar }) {
  const s = STATUS[status];
  return (
    <span className="flex w-full flex-col items-center gap-2">
      <span className="relative block h-28 w-full max-w-20 rounded-t-full border-4 border-b-0 border-brand bg-kuningan">
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-0 origin-left rounded-t-full border-2 border-b-0 transition-transform duration-500 ease-out",
            s.pintu,
            status === "KOSONG" &&
              "[transform:perspective(500px)_rotateY(-28deg)] group-hover:[transform:perspective(500px)_rotateY(-58deg)]",
          )}
        >
          <span className="absolute top-2/3 right-1.5 size-2.5 rounded-full bg-brand" />
        </span>
        <span className="absolute inset-x-0 top-8 text-center font-display text-base text-tinta">
          <span className="sr-only">Kamar </span>
          {nomor}
        </span>
      </span>
      <span className={cn("text-sm font-semibold", s.teks)}>{s.label}</span>
    </span>
  );
}

/** Semua kamar sebagai lorong berpintu. Kamar kosong bisa diklik; statusnya selalu tertulis. */
export function PapanKamar({ kamar }: { kamar: Pick<PapanKamarItem, "nomor" | "slug" | "status">[] }) {
  return (
    <ul className="gulir-anak flex flex-wrap justify-center gap-x-4 gap-y-6 sm:gap-x-8">
      {kamar.map((k) => (
        <li key={k.slug} className="flex w-20">
          {k.status === "KOSONG" ? (
            <Link
              href={`/kamar/${k.slug}`}
              className="group w-full rounded-t-full transition-[translate] duration-300 hover:-translate-y-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <Pintu nomor={k.nomor} status={k.status} />
            </Link>
          ) : (
            <Pintu nomor={k.nomor} status={k.status} />
          )}
        </li>
      ))}
    </ul>
  );
}
