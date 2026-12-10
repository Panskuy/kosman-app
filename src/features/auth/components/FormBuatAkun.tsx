"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { InfoLoginSalin } from "@/components/shared/InfoLoginSalin";
import { PasswordBaruField } from "@/components/shared/PasswordBaruField";
import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import { PASSWORD_MIN } from "../schemas/pengguna-schema";
import { buatAkun } from "../server/pengguna-actions";

const AWAL = { name: "", email: "", password: "" };

export function FormBuatAkun() {
  const [state, formAction, pending] = useActionState(buatAkun, null);
  // Input dikontrol agar isian tidak hilang saat server mengembalikan error.
  const [nilai, setNilai] = useState(AWAL);
  const [tampilkanHasil, setTampilkanHasil] = useState(true);

  const err = state && !state.ok ? state.fieldErrors : undefined;
  const ubah = (field: keyof typeof AWAL) => (value: string) => setNilai((v) => ({ ...v, [field]: value }));

  if (state?.ok && tampilkanHasil) {
    return (
      <div className="flex flex-col gap-5">
        <p role="status" className="text-sm">
          Akun Penjaga <strong>{nilai.name}</strong> berhasil dibuat.
        </p>
        <InfoLoginSalin email={state.data.email} password={nilai.password} />
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setNilai(AWAL);
              setTampilkanHasil(false);
            }}
          >
            Buat akun lain
          </Button>
          <Link href="/admin/pengguna" className={buttonStyles()}>
            Kembali ke daftar akun
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      action={(formData) => {
        setTampilkanHasil(true);
        formAction(formData);
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}

      {/* Akun penghuni dibuat di menu Penghuni bersama data huniannya; di sini hanya Penjaga. */}
      <input type="hidden" name="role" value="penjaga" />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Nama lengkap</Label>
        <Input
          id="name"
          name="name"
          autoComplete="off"
          value={nilai.name}
          onChange={(e) => ubah("name")(e.target.value)}
          aria-invalid={err?.name ? true : undefined}
          aria-describedby={err?.name ? "name-error" : undefined}
          disabled={pending}
          required
        />
        <FieldError id="name-error" message={err?.name?.[0]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="email@contoh.com"
          value={nilai.email}
          onChange={(e) => ubah("email")(e.target.value)}
          aria-invalid={err?.email ? true : undefined}
          aria-describedby={err?.email ? "email-error" : undefined}
          disabled={pending}
          required
        />
        <FieldError id="email-error" message={err?.email?.[0]} />
      </div>

      <PasswordBaruField
        panjangMin={PASSWORD_MIN}
        id="password"
        label="Password awal"
        value={nilai.password}
        onChange={ubah("password")}
        error={err?.password?.[0]}
        disabled={pending}
      />

      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" disabled={pending}>
          {pending ? "Membuat akun..." : "Buat akun"}
        </Button>
        <Link href="/admin/pengguna" className={buttonStyles({ variant: "secondary" })}>
          Batal
        </Link>
      </div>
    </form>
  );
}
