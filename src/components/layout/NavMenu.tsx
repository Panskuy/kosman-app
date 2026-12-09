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
          <p className="px-3 text-xs font-medium text-neutral-500">{group.label}</p>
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
                      "block rounded-md px-3 py-2 text-sm transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                      aktif
                        ? "bg-brand-soft font-medium text-brand"
                        : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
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
