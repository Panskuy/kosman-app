import type { StatusKamar } from "@prisma/client";

import { Chip, type NadaStatus } from "@/components/ui/Chip";

import { STATUS_KAMAR_LABEL } from "../schemas/kamar-schema";

// DESIGN.md §6.3: Kosong = ok, Terbooking = warn, Terisi = netral.
const NADA: Record<StatusKamar, NadaStatus> = {
  KOSONG: "ok",
  TERBOOKING: "warn",
  TERISI: "netral",
};

export function StatusKamarBadge({ status, className }: { status: StatusKamar; className?: string }) {
  return (
    <Chip nada={NADA[status]} className={className}>
      {STATUS_KAMAR_LABEL[status]}
    </Chip>
  );
}
