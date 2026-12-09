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
    <div className="flex flex-col gap-3 rounded-[10px] border border-garis bg-latar p-4">
      <dl className="grid grid-cols-[5rem_1fr] gap-y-1 text-sm">
        <dt className="text-redup">Email</dt>
        <dd className="font-semibold break-all">{email}</dd>
        <dt className="text-redup">Password</dt>
        <dd className="font-mono font-semibold break-all">{password}</dd>
      </dl>
      <p className="text-sm text-redup">
        Password hanya ditampilkan sekarang. Kirimkan langsung ke pemilik akun secara pribadi, dan minta ia menggantinya setelah masuk.
      </p>
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={salin}>
          Salin info login
        </Button>
        <span role="status" className="text-sm text-redup">
          {status === "tersalin" && "Tersalin."}
          {status === "gagal" && "Gagal menyalin, salin manual."}
        </span>
      </div>
    </div>
  );
}
