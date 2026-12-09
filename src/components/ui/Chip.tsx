import { cn } from "@/lib/cn";

export type NadaStatus = "ok" | "warn" | "netral" | "danger";

const NADA: Record<NadaStatus, string> = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  netral: "bg-netral-soft text-netral",
  danger: "bg-danger-soft text-danger",
};

/**
 * Chip status (DESIGN.md §6.3). Teks selalu nama statusnya; warna hanya penguat.
 * Pemetaan status ke nada ada di modul masing-masing.
 */
export function Chip({ nada, children, className }: { nada: NadaStatus; children: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-md px-[9px] py-[3px] text-xs leading-4 font-semibold whitespace-nowrap",
        NADA[nada],
        className,
      )}
    >
      {children}
    </span>
  );
}
