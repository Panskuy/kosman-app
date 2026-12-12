"use client";

import { useDigulir } from "@/hooks/useDigulir";
import { cn } from "@/lib/cn";

import { NamaKos } from "./NamaKos";
import { NavPenghuni } from "./NavPenghuni";

/** Header penghuni: di posisi paling atas menyatu dengan kepala halaman (brand), setelah digulir berwarna permukaan. */
export function HeaderPenghuni() {
  const digulir = useDigulir();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 transition-[background-color,box-shadow] duration-200",
        digulir ? "bg-permukaan shadow-[0_1px_0_var(--color-garis)]" : "bg-brand shadow-[0_2px_0_var(--color-brand)]",
      )}
    >
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <NamaKos terang={!digulir} />
        <NavPenghuni posisi="atas" terang={!digulir} />
      </div>
    </header>
  );
}
