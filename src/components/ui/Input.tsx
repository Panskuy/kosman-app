import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

/**
 * Gaya bersama input, select, dan textarea (DESIGN.md §6.2): tepi `garis-input`,
 * isi 16 px (iOS tidak zoom otomatis), cincin fokus solid `brand`.
 */
export const gayaKolom = cn(
  "w-full rounded-[10px] border border-garis-input bg-permukaan px-3 text-base text-tinta",
  "placeholder:text-redup",
  "focus:outline-2 focus:outline-offset-2 focus:outline-brand",
  "aria-invalid:border-danger aria-invalid:focus:outline-danger",
  "disabled:cursor-not-allowed disabled:bg-segmen disabled:text-redup",
);

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(gayaKolom, "h-12", className)} {...props} />;
}
