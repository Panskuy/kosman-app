"use client";

import Link from "next/link";

import { useDigulir } from "@/hooks/useDigulir";
import { cn } from "@/lib/cn";

/**
 * Header halaman tanpa akun: landing, daftar kamar, detail kamar, dan login. Menempel di atas layar.
 * Selagi halaman di posisi paling atas warnanya menyatu dengan bidang brand di bawahnya,
 * setelah digulir kembali ke warna permukaan.
 */
export function HeaderPublik() {
  const digulir = useDigulir();
  const warna = digulir ? "text-brand focus-visible:outline-brand" : "text-white focus-visible:outline-white";
  const fokus = "focus-visible:outline-2 focus-visible:outline-offset-2";
  const tautan = cn("inline-flex min-h-11 items-center text-sm font-semibold underline-offset-2 hover:underline", fokus, warna);

  return (
    <header
      className={cn(
        // Tanpa border. Di atas, bayangan 2 px sewarna menutup celah piksel dengan bidang di bawahnya;
        // setelah digulir, 1 px menjadi pemisah dari isi halaman.
        "sticky top-0 z-30 transition-[background-color,box-shadow] duration-200",
        digulir ? "bg-permukaan shadow-[0_1px_0_var(--color-garis)]" : "bg-brand shadow-[0_2px_0_var(--color-brand)]",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className={cn("inline-flex min-h-11 items-center font-display text-xl", fokus, warna)}
        >
          Zanjabila Kos
        </Link>
        <nav aria-label="Menu utama" className="flex items-center gap-5">
          <Link href="/kamar" className={tautan}>
            Daftar kamar
          </Link>
          <Link href="/login" className={tautan}>
            Masuk
          </Link>
        </nav>
      </div>
    </header>
  );
}
