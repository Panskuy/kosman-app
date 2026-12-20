"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Gambar, type NamaIkon } from "@/components/shared/Ikon";
import type { MenuGroup } from "@/config/navigation";
import { cn } from "@/lib/cn";

import { LabelMenu } from "./LabelMenu";

const IKON_MENU: Record<string, NamaIkon> = {
  "/admin/dashboard": "petak",
  "/admin/kamar": "pintu",
  "/admin/penghuni": "dua",
  "/admin/booking": "tanggal",
  "/admin/pembayaran": "uang",
  "/admin/komplain": "alat",
  "/admin/pengumuman": "toa",
  "/admin/keuangan": "tukar",
  "/admin/laporan": "dokumen",
  "/admin/pengguna": "kunci",
};

function isAktif(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

type Props = {
  groups: MenuGroup[];
  /** Dipanggil saat link diklik, mis. untuk menutup menu HP. */
  onNavigate?: () => void;
};

export function NavMenu({ groups, onNavigate }: Props) {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu utama" className="flex flex-col gap-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-xs font-semibold text-white/80">{group.label}</p>
          <ul className="mt-2 flex flex-col gap-0.5">
            {group.items.map((item) => {
              const aktif = isAktif(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={aktif ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-full px-3 text-sm transition-colors duration-150",
                      "focus-visible:outline-2 focus-visible:-outline-offset-2",
                      aktif
                        ? "bg-permukaan font-bold text-brand focus-visible:outline-brand"
                        : "font-medium text-white hover:bg-brand-hover focus-visible:outline-white",
                    )}
                  >
                    <Gambar nama={IKON_MENU[item.href] ?? "petak"} />
                    <LabelMenu label={item.label} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
