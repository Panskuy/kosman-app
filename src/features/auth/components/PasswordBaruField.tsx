"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { buatPasswordAcak } from "@/lib/password-acak";

import { PASSWORD_MIN } from "../schemas/pengguna-schema";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  label?: string;
};

/** Input password baru + tombol tampilkan + tombol buat password acak. */
export function PasswordBaruField({ id, value, onChange, error, disabled, label = "Password" }: Props) {
  const [lihat, setLihat] = useState(false);
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            id={id}
            name="password"
            type={lihat ? "text" : "password"}
            autoComplete="new-password"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="pr-24"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
            disabled={disabled}
            required
          />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            aria-pressed={lihat}
            aria-controls={id}
            className="absolute inset-y-1 right-1 rounded px-3 text-sm font-medium text-neutral-600 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand"
          >
            {lihat ? "Sembunyikan" : "Tampilkan"}
          </button>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            onChange(buatPasswordAcak());
            setLihat(true);
          }}
          disabled={disabled}
        >
          Buat acak
        </Button>
      </div>
      <p id={hintId} className="text-xs text-neutral-500">
        Minimal {PASSWORD_MIN} karakter.
      </p>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
