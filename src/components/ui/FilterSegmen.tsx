import Link from "next/link";

import { cn } from "@/lib/cn";

type Opsi = { href: string; label: string; aktif: boolean };

/**
 * Filter segmen berbasis tautan (DESIGN.md §6.7): pilihan tersimpan di URL,
 * jadi bisa dibagikan dan tombol Kembali browser tetap bekerja.
 */
export function FilterSegmen({ label, opsi }: { label: string; opsi: Opsi[] }) {
  return (
    <nav aria-label={label} className="inline-flex max-w-full rounded-[10px] bg-segmen p-1">
      <ul className="flex flex-wrap gap-1">
        {opsi.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              aria-current={o.aktif ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-[8px] px-4 text-sm transition-colors duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                o.aktif ? "bg-permukaan font-bold text-tinta" : "font-medium text-redup hover:text-tinta",
              )}
            >
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
