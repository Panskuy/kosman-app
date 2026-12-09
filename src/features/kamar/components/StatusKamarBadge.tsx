import type { StatusKamar } from "@prisma/client";

import { cn } from "@/lib/cn";

import { STATUS_KAMAR_LABEL } from "../schemas/kamar-schema";

// Kosong = bisa ditempati, jadi satu-satunya yang diberi warna menonjol.
const WARNA: Record<StatusKamar, string> = {
  KOSONG: "bg-emerald-100 text-emerald-800",
  TERBOOKING: "bg-amber-100 text-amber-900",
  TERISI: "bg-neutral-200 text-neutral-700",
};

export function StatusKamarBadge({ status, className }: { status: StatusKamar; className?: string }) {
  return (
    <span className={cn("inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap", WARNA[status], className)}>
      {STATUS_KAMAR_LABEL[status]}
    </span>
  );
}
