import type { ReactNode } from "react";

import type { MenuGroup } from "@/config/navigation";

import { MobileNav } from "./MobileNav";
import { NamaKos } from "./NamaKos";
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
      <aside className="hidden border-r border-garis bg-permukaan lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-6 lg:overflow-y-auto lg:px-3 lg:py-5">
        <div className="px-3">
          <NamaKos />
          <p className="text-xs text-redup">KOSMAN · panel pengelola</p>
        </div>
        <NavMenu groups={menu} />
        <div className="mt-auto border-t border-garis px-3 pt-4">{akun}</div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-garis bg-permukaan px-4 py-2 lg:hidden">
          <NamaKos />
          <MobileNav groups={menu} footer={akun} />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
