import { cn } from "@/lib/cn";

/**
 * Latar bingkai foto kamar: gambar pintu. Selalu dipasang di bawah foto, jadi tetap terlihat
 * bila foto belum diunggah atau filenya gagal dimuat.
 */
export function LatarFoto({ keterangan }: { keterangan?: string }) {
  return (
    <span className={cn("absolute inset-0 flex flex-col items-center gap-2 bg-foto", keterangan ? "justify-end pb-3" : "justify-center")}>
      <svg viewBox="0 0 80 100" aria-hidden="true" className="h-1/2 text-brand/35">
        <path d="M14 96V30a26 26 0 0 1 52 0v66" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M24 44V30a16 16 0 0 1 32 0v14z" fill="currentColor" fillOpacity=".5" />
        <circle cx="54" cy="64" r="4" fill="currentColor" />
        <path d="M4 96h72" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </svg>
      {keterangan && <span className="text-sm text-redup">{keterangan}</span>}
    </span>
  );
}
