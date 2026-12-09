"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { MenuGroup } from "@/config/navigation";
import { cn } from "@/lib/cn";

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
          <p className="px-3 text-xs font-semibold text-redup">{group.label}</p>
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
                      "flex min-h-11 items-center rounded-md px-3 text-sm transition-colors duration-150",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                      aktif ? "bg-segmen font-bold text-brand" : "font-medium text-tinta hover:bg-segmen",
                    )}
                  >
                    {item.label}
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
