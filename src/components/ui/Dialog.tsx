"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** "lebar" untuk menampilkan foto; selain itu dialog konfirmasi biasa. */
  lebar?: "biasa" | "lebar";
};

/**
 * Dialog modal memakai <dialog> bawaan browser: fokus terkunci di dalam,
 * Escape menutup, dan fokus kembali ke elemen pemicu saat ditutup.
 */
export function Dialog({ open, onClose, title, children, lebar = "biasa" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const judulId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // klik di area gelap (di luar kotak) menutup dialog
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby={judulId}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-[14px] bg-permukaan p-0 text-tinta shadow-lg backdrop:bg-tinta/40",
        lebar === "lebar" ? "max-w-4xl" : "max-w-md",
      )}
    >
      {open && (
        <div className={cn("flex flex-col gap-5", lebar === "lebar" ? "p-4 sm:p-6" : "p-6")}>
          <h2 id={judulId} className="font-display text-xl">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
