"use client";

import { Button } from "@/components/ui/Button";

/**
 * Isi error.tsx (DESIGN.md §8): sebut apa yang gagal dan apa yang bisa dilakukan.
 * Detail error tidak ditampilkan; sudah dicatat di server.
 */
export function KeadaanGalat({ apa, reset }: { apa: string; reset: () => void }) {
  return (
    <div role="alert" className="flex max-w-xl flex-col items-start gap-4 rounded-[20px] border border-garis bg-permukaan p-5">
      <p>
        {apa} gagal dimuat. Periksa koneksi internet, lalu coba lagi. Jika tetap gagal, hubungi pengelola kos.
      </p>
      <Button variant="secondary" onClick={reset}>
        Coba lagi
      </Button>
    </div>
  );
}
