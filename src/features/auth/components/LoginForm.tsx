"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { tujuanSetelahLogin } from "@/config/permissions";
import { authClient } from "@/lib/auth-client";

import { loginSchema } from "../schemas/login-schema";

type FieldErrors = Partial<Record<"email" | "password", string>>;

/** Pesan error yang aman ditampilkan: tidak membedakan "email tidak ada" vs "password salah". */
function pesanErrorLogin(error: { status?: number; code?: string }): string {
  if (error.status === 429) return "Terlalu banyak percobaan masuk. Tunggu 1 menit lalu coba lagi.";
  if (error.code === "BANNED_USER") return "Akun ini dinonaktifkan. Hubungi pemilik kos.";
  if (error.status === 401) return "Email atau password salah.";
  return "Gagal masuk. Coba lagi beberapa saat lagi.";
}

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [lihatPassword, setLihatPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: form.get("email"),
      password: form.get("password"),
    });

    if (!parsed.success) {
      const errors = z.flattenError(parsed.error).fieldErrors;
      setFieldErrors({ email: errors.email?.[0], password: errors.password?.[0] });
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setPending(true);

    try {
      const { data, error } = await authClient.signIn.email(parsed.data);
      if (error || !data) {
        setFormError(pesanErrorLogin(error ?? {}));
        setPending(false);
        return;
      }
      // pending dibiarkan true sampai halaman berpindah, agar tidak bisa submit dobel.
      router.replace(tujuanSetelahLogin(data.user.role, next));
      router.refresh();
    } catch {
      setFormError("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {formError && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="email@contoh.com"
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
          disabled={pending}
          required
        />
        {fieldErrors.email && (
          <p id="email-error" className="text-sm text-danger">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={lihatPassword ? "text" : "password"}
            autoComplete="current-password"
            className="pr-20"
            aria-invalid={fieldErrors.password ? true : undefined}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            disabled={pending}
            required
          />
          <button
            type="button"
            onClick={() => setLihatPassword((v) => !v)}
            aria-pressed={lihatPassword}
            aria-controls="password"
            className="absolute inset-y-1 right-1 rounded px-3 text-sm font-medium text-neutral-600 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand"
          >
            {lihatPassword ? "Sembunyikan" : "Tampilkan"}
          </button>
        </div>
        {fieldErrors.password && (
          <p id="password-error" className="text-sm text-danger">
            {fieldErrors.password}
          </p>
        )}
      </div>

      <Button type="submit" disabled={pending} className="mt-1 w-full">
        {pending ? "Memeriksa..." : "Masuk"}
      </Button>
    </form>
  );
}
