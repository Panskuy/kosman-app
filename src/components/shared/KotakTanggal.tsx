/** Kotak kalender kecil. Hanya gambar: tanggal lengkapnya tetap ditulis sebagai teks di sebelahnya. */
export function KotakTanggal({ atas, bawah }: { atas: string; bawah: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-14 shrink-0 flex-col items-center justify-center rounded-[10px] bg-segmen"
    >
      <span className="font-display text-lg leading-6">{atas}</span>
      <span className="text-xs leading-4 text-redup">{bawah}</span>
    </span>
  );
}
