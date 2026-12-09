/** Isi loading.tsx: kerangka sederhana + teks untuk pembaca layar (DESIGN.md §8). */
export function KeadaanMemuat({ apa, baris = 3 }: { apa: string; baris?: number }) {
  return (
    <div role="status" className="flex max-w-3xl flex-col gap-4">
      <span className="sr-only">Memuat {apa}</span>
      <div aria-hidden="true" className="h-8 w-48 rounded-md bg-segmen" />
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} aria-hidden="true" className="h-20 rounded-[14px] border border-garis bg-permukaan" />
      ))}
    </div>
  );
}
