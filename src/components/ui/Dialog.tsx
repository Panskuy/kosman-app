"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

/**
 * Dialog modal memakai <dialog> bawaan browser: fokus terkunci di dalam,
 * Escape menutup, dan fokus kembali ke elemen pemicu saat ditutup.
 */
export function Dialog({ open, onClose, title, children }: Props) {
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
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[14px] bg-permukaan p-0 text-tinta shadow-lg backdrop:bg-tinta/40"
    >
      {open && (
        <div className="flex flex-col gap-5 p-6">
          <h2 id={judulId} className="font-display text-xl">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
