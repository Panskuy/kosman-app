"use client";

import { useSyncExternalStore } from "react";

function langganan(panggil: () => void) {
  window.addEventListener("scroll", panggil, { passive: true });
  return () => window.removeEventListener("scroll", panggil);
}

/** `true` setelah halaman digulir dari posisi paling atas. Di server selalu `false`. */
export function useDigulir() {
  return useSyncExternalStore(
    langganan,
    () => window.scrollY > 8,
    () => false,
  );
}
