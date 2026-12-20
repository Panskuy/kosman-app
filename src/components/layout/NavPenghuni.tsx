"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { MENU_PENGHUNI } from "@/config/navigation";
import { cn } from "@/lib/cn";

import { LabelMenu } from "./LabelMenu";

/**
 * Tab penghuni (DESIGN.md §6.8): navigasi bawah tetap di HP, deretan tab di header pada layar lebar.
 * Tab aktif: teks brand tebal + garis 3 px, jadi tidak bergantung pada warna saja.
 */
export function NavPenghuni({ posisi, terang = false }: { posisi: "bawah" | "atas"; terang?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Menu penghuni"
      className={cn(
        posisi === "bawah"
          ? "fixed inset-x-0 bottom-0 z-30 border-t border-garis bg-permukaan pb-[env(safe-area-inset-bottom)] sm:hidden"
          : "hidden sm:block",
      )}
    >
      <ul className={cn("flex", posisi === "bawah" ? "justify-around" : "gap-1")}>
        {MENU_PENGHUNI.map((item) => {
          const aktif = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className={posisi === "bawah" ? "flex-1" : undefined}>
              <Link
                href={item.href}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "flex h-14 items-center justify-center border-b-[3px] px-4 text-sm transition-colors duration-150",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2",
                  terang ? "text-white focus-visible:outline-white" : "focus-visible:outline-brand",
                  aktif ? "font-bold" : "border-transparent font-medium",
                  aktif && (terang ? "border-white" : "border-brand text-brand"),
                  !aktif && !terang && "text-redup hover:text-tinta",
                )}
              >
                <LabelMenu label={item.label} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
