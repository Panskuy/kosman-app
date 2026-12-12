"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Ambil ulang data halaman saat pengguna kembali ke tab atau aplikasi ini.
 * Posisi gulir dan isian form tidak hilang.
 */
export function SegarkanSaatKembali() {
  const router = useRouter();

  useEffect(() => {
    function saatTampil() {
      if (document.visibilityState === "visible") router.refresh();
    }
    document.addEventListener("visibilitychange", saatTampil);
    return () => document.removeEventListener("visibilitychange", saatTampil);
  }, [router]);

  return null;
}
