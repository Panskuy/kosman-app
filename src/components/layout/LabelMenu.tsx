"use client";

import { useLinkStatus } from "next/link";

/**
 * Teks menu yang berkedip pelan selama halaman tujuannya dimuat. Dipakai di dalam <Link>.
 * Ini pengganti loading.tsx, yang tidak boleh dipakai: lihat ATURAN-KODE §7.
 */
export function LabelMenu({ label }: { label: string }) {
  const { pending } = useLinkStatus();

  return (
    <span className={pending ? "animate-pulse motion-reduce:opacity-60" : undefined}>
      {label}
      {pending && <span className="sr-only"> (sedang dimuat)</span>}
    </span>
  );
}
