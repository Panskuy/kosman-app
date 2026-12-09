import type { ReactNode } from "react";

import type { MenuGroup } from "@/config/navigation";

import { MobileNav } from "./MobileNav";
import { NavMenu } from "./NavMenu";

type Props = {
  menu: MenuGroup[];
  /** Info akun + tombol keluar, ditaruh di bagian bawah menu. */
  akun: ReactNode;
  children: ReactNode;
};

/** Kerangka semua halaman /admin: menu samping (layar lebar) atau menu lipat (HP). */
export function AdminShell({ menu, akun, children }: Props) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="hidden border-r border-neutral-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-6 lg:overflow-y-auto lg:px-3 lg:py-5">
        <div className="px-3">
          <p className="font-semibold">KOSMAN</p>
          <p className="text-xs text-neutral-500">Zanjabila Kos</p>
        </div>
        <NavMenu groups={menu} />
        <div className="mt-auto border-t border-neutral-200 px-3 pt-4">{akun}</div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
          <span className="font-semibold">KOSMAN</span>
          <MobileNav groups={menu} footer={akun} />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
