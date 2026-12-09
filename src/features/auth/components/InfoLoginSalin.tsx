"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";

type Props = { email: string; password: string };

/**
 * Menampilkan email + password SEKALI setelah akun dibuat / password di-reset,
 * agar pemilik bisa menyalin dan mengirimkannya ke penghuni. Password tidak disimpan di mana pun.
 */
export function InfoLoginSalin({ email, password }: Props) {
  const [status, setStatus] = useState<"idle" | "tersalin" | "gagal">("idle");

  async function salin() {
    const teks = `Login KOSMAN\nEmail: ${email}\nPassword: ${password}\n\nSetelah masuk, segera ganti password lewat menu Ganti password.`;
    try {
      await navigator.clipboard.writeText(teks);
      setStatus("tersalin");
    } catch {
      setStatus("gagal");
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-4">
      <dl className="grid grid-cols-[5rem_1fr] gap-y-1 text-sm">
        <dt className="text-neutral-500">Email</dt>
        <dd className="font-medium break-all">{email}</dd>
        <dt className="text-neutral-500">Password</dt>
        <dd className="font-mono font-medium break-all">{password}</dd>
      </dl>
      <p className="text-xs text-neutral-600">
        Password hanya ditampilkan sekarang. Kirimkan langsung ke pemilik akun secara pribadi, dan minta ia menggantinya setelah masuk.
      </p>
      <div className="flex items-center gap-3">
        <Button variant="secondary" size="sm" onClick={salin}>
          Salin info login
        </Button>
        <span role="status" className="text-sm text-neutral-600">
          {status === "tersalin" && "Tersalin."}
          {status === "gagal" && "Gagal menyalin, salin manual."}
        </span>
      </div>
    </div>
  );
}
