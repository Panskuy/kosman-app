import { cn } from "@/lib/cn";

/** Nama kos sebagai teks (DESIGN.md §6.8): belum ada logo resmi dari pemilik. */
export function NamaKos({ className }: { className?: string }) {
  return <p className={cn("font-display text-lg text-brand", className)}>Zanjabila Kos</p>;
}
