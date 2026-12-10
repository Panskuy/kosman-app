import { cn } from "@/lib/cn";

import { FieldError } from "./FieldError";

export type OpsiTombol<T extends string> = { nilai: T; label: string };

/**
 * Pilihan tunggal berbentuk tombol (radio asli, jadi bisa dipakai keyboard dan ikut terkirim di form).
 * Dipakai untuk pilihan pendek yang lebih cepat dipindai daripada dropdown.
 * Nama field di form sama dengan `id`, kecuali `nama` diisi.
 */
export function PilihanTombol<T extends string>({
  id,
  nama,
  judul,
  opsi,
  nilai,
  onPilih,
  error,
  keterangan,
  disabled,
}: {
  id: string;
  nama?: string;
  judul: string;
  opsi: readonly OpsiTombol<T>[];
  nilai: T | "";
  onPilih: (nilai: T) => void;
  error?: string;
  /** Id elemen keterangan di luar komponen, untuk aria-describedby. */
  keterangan?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-tinta" id={`${id}-label`}>
        {judul}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : keterangan}
        className="flex flex-wrap gap-2"
      >
        {opsi.map((o) => (
          <label
            key={o.nilai}
            className={cn(
              "flex h-12 cursor-pointer items-center gap-2 rounded-[10px] border px-4 text-sm font-semibold",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
              nilai === o.nilai ? "border-brand bg-brand-soft" : "border-garis-input bg-permukaan hover:bg-latar",
            )}
          >
            <input
              type="radio"
              name={nama ?? id}
              value={o.nilai}
              checked={nilai === o.nilai}
              onChange={() => onPilih(o.nilai)}
              disabled={disabled}
              className="accent-brand"
            />
            {o.label}
          </label>
        ))}
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
