"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { authClient } from "@/lib/auth-client";

import { gantiPasswordSchema, PASSWORD_MIN } from "../schemas/pengguna-schema";

type Field = "passwordLama" | "passwordBaru" | "konfirmasi";
const KOSONG: Record<Field, string> = { passwordLama: "", passwordBaru: "", konfirmasi: "" };

function pesanError(error: { status?: number; code?: string }): { form?: string; field?: Partial<Record<Field, string>> } {
  if (error.status === 429) return { form: "Terlalu banyak percobaan. Tunggu 1 menit lalu coba lagi." };
  if (error.code === "INVALID_PASSWORD") return { field: { passwordLama: "Password lama salah" } };
  if (error.code === "PASSWORD_TOO_SHORT") return { field: { passwordBaru: `Minimal ${PASSWORD_MIN} karakter` } };
  if (error.code === "PASSWORD_TOO_LONG") return { field: { passwordBaru: "Password terlalu panjang" } };
  return { form: "Gagal mengganti password. Coba lagi beberapa saat lagi." };
}

/**
 * Lewat authClient (HTTP /api/auth/change-password), bukan Server Action, agar kena
 * rate limit Better Auth: password lama tidak bisa ditebak berulang-ulang (ATURAN-KODE §2.8).
 */
export function FormGantiPassword() {
  const [nilai, setNilai] = useState(KOSONG);
  const [lihat, setLihat] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorForm, setErrorForm] = useState<string>();
  const [errorField, setErrorField] = useState<Partial<Record<Field, string>>>({});
  const [berhasil, setBerhasil] = useState(false);

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setErrorForm(undefined);
    setBerhasil(false);

    const parsed = gantiPasswordSchema.safeParse(nilai);
    if (!parsed.success) {
      const f = z.flattenError(parsed.error).fieldErrors;
      setErrorField({ passwordLama: f.passwordLama?.[0], passwordBaru: f.passwordBaru?.[0], konfirmasi: f.konfirmasi?.[0] });
      return;
    }
    setErrorField({});
    setPending(true);

    try {
      const { error } = await authClient.changePassword({
        currentPassword: parsed.data.passwordLama,
        newPassword: parsed.data.passwordBaru,
        // keluarkan sesi di perangkat lain (mis. HP yang hilang); sesi di perangkat ini tetap
        revokeOtherSessions: true,
      });
      if (error) {
        const p = pesanError(error);
        setErrorForm(p.form);
        setErrorField(p.field ?? {});
      } else {
        setNilai(KOSONG);
        setBerhasil(true);
      }
    } catch {
      setErrorForm("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setPending(false);
    }
  }

  const input = (field: Field, label: string, autoComplete: string, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={field}>{label}</Label>
      <Input
        id={field}
        name={field}
        type={lihat ? "text" : "password"}
        autoComplete={autoComplete}
        value={nilai[field]}
        onChange={(e) => setNilai((v) => ({ ...v, [field]: e.target.value }))}
        aria-invalid={errorField[field] ? true : undefined}
        aria-describedby={errorField[field] ? `${field}-error` : hint ? `${field}-hint` : undefined}
        disabled={pending}
        required
      />
      {errorField[field] ? (
        <FieldError id={`${field}-error`} message={errorField[field]} />
      ) : (
        hint && (
          <p id={`${field}-hint`} className="text-sm text-redup">
            {hint}
          </p>
        )
      )}
    </div>
  );

  return (
    <form onSubmit={kirim} noValidate className="flex flex-col gap-5">
      {errorForm && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {errorForm}
        </p>
      )}
      {berhasil && (
        <p role="status" className="rounded-[10px] bg-ok-soft px-3 py-2.5 text-sm text-ok">
          Password berhasil diganti. Akun ini sudah dikeluarkan dari perangkat lain.
        </p>
      )}

      {input("passwordLama", "Password lama", "current-password")}
      {input("passwordBaru", "Password baru", "new-password", `Minimal ${PASSWORD_MIN} karakter.`)}
      {input("konfirmasi", "Ulangi password baru", "new-password")}

      <label className="flex min-h-11 items-center gap-2 self-start text-sm">
        <input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} className="accent-brand" />
        Tampilkan password
      </label>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Ganti password"}
        </Button>
      </div>
    </form>
  );
}
