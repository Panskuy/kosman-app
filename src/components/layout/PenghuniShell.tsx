import type { ReactNode } from "react";

import { NamaKos } from "./NamaKos";
import { NavPenghuni } from "./NavPenghuni";

/** Kerangka semua halaman /penghuni: header + tab (layar lebar) atau navigasi bawah (HP). */
export function PenghuniShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-garis bg-permukaan">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <NamaKos />
          <NavPenghuni posisi="atas" />
        </div>
      </header>
      {/* pb-24: ruang untuk navigasi bawah di HP */}
      <main className="mx-auto max-w-3xl px-4 pt-6 pb-24 sm:pb-12">{children}</main>
      <NavPenghuni posisi="bawah" />
    </div>
  );
}
