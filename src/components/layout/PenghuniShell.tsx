import type { ReactNode } from "react";

import { HeaderPenghuni } from "./HeaderPenghuni";
import { NavPenghuni } from "./NavPenghuni";

/** Kerangka semua halaman /penghuni: header + tab (layar lebar) atau navigasi bawah (HP). */
export function PenghuniShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <HeaderPenghuni />
      {/* pb-24: ruang untuk navigasi bawah di HP */}
      <main className="urut-halaman mx-auto max-w-3xl px-4 pt-6 pb-24 sm:pb-12">{children}</main>
      <NavPenghuni posisi="bawah" />
    </div>
  );
}
