"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import type { MenuGroup } from "@/config/navigation";

import { NavMenu } from "./NavMenu";

type Props = {
  groups: MenuGroup[];
  /** Isi bagian bawah panel, mis. info akun dan tombol keluar. */
  footer: ReactNode;
};

/** Tombol "Menu" + panel menu yang muncul dari kiri, khusus layar kecil. */
export function MobileNav({ groups, footer }: Props) {
  const [terbuka, setTerbuka] = useState(false);
  const tombolRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Saat terbuka: kunci scroll halaman, fokus ke link pertama, Escape menutup.
  // Saat tertutup: fokus kembali ke tombol "Menu".
  useEffect(() => {
    if (!terbuka) return;

    const tombol = tombolRef.current;
    const overflowSebelumnya = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setTerbuka(false);
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = overflowSebelumnya;
      document.removeEventListener("keydown", onKeyDown);
      tombol?.focus();
    };
  }, [terbuka]);

  return (
    <>
      <button
        ref={tombolRef}
        type="button"
        onClick={() => setTerbuka(true)}
        aria-expanded={terbuka}
        aria-controls="menu-hp"
        className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Menu
      </button>

      {terbuka && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-neutral-900/40" onClick={() => setTerbuka(false)} />
          <div
            ref={panelRef}
            id="menu-hp"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-6 overflow-y-auto bg-white px-3 py-4"
          >
            <div className="flex items-center justify-between px-3">
              <span className="font-semibold">KOSMAN</span>
              <button
                type="button"
                onClick={() => setTerbuka(false)}
                className="rounded-md px-2 py-1 text-sm text-neutral-600 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand"
              >
                Tutup
              </button>
            </div>
            <NavMenu groups={groups} onNavigate={() => setTerbuka(false)} />
            <div className="mt-auto border-t border-neutral-200 px-3 pt-4">{footer}</div>
          </div>
        </div>
      )}
    </>
  );
}
