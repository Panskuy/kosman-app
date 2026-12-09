import { cn } from "@/lib/cn";

/**
 * Pelat nomor pintu kamar (DESIGN.md §5), motif identitas KOSMAN.
 * Hanya untuk nomor kamar, jangan dipakai sebagai label lain.
 */
export function PelatKamar({
  nomor,
  ukuran = "kecil",
  className,
}: {
  nomor: string;
  ukuran?: "kecil" | "besar";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-full border border-kuningan-garis bg-kuningan font-display leading-none whitespace-nowrap text-tinta",
        ukuran === "kecil" ? "px-3 py-1 text-base" : "px-[18px] py-2 text-[22px]",
        className,
      )}
    >
      <span className="sr-only">Kamar </span>
      {nomor}
    </span>
  );
}
