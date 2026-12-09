"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { ROLE_LABEL } from "@/config/permissions";
import { cn } from "@/lib/cn";

import { ROLE_DAPAT_DIBUAT, type RoleDapatDibuat } from "../schemas/pengguna-schema";
import { buatAkun } from "../server/pengguna-actions";
import { InfoLoginSalin } from "./InfoLoginSalin";
import { PasswordBaruField } from "./PasswordBaruField";

const KETERANGAN_ROLE: Record<RoleDapatDibuat, string> = {
  penjaga: "Kelola komplain, ubah status kamar, lihat dashboard (tanpa foto KTP).",
  penghuni: "Unggah bukti pembayaran, buat komplain, baca pengumuman.",
};

const AWAL = { name: "", email: "", role: "" as RoleDapatDibuat | "", password: "" };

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
          Akun <strong>{nilai.name}</strong> ({nilai.role && ROLE_LABEL[nilai.role]}) berhasil dibuat.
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
          {nilai.role === "penghuni" ? (
            <Link href={`/admin/penghuni/baru?akun=${state.data.id}`} className={buttonStyles()}>
              Lengkapi data penghuni
            </Link>
          ) : (
            <Link href="/admin/pengguna" className={buttonStyles()}>
              Kembali ke daftar akun
            </Link>
          )}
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
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}

      <fieldset className="flex flex-col gap-2" disabled={pending}>
        <legend className="text-sm font-medium text-neutral-800">Jenis akun</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ROLE_DAPAT_DIBUAT.map((role) => (
            <label
              key={role}
              className={cn(
                "flex cursor-pointer flex-col gap-1 rounded-md border p-3 text-sm",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
                nilai.role === role ? "border-brand bg-brand-soft" : "border-neutral-300 bg-white hover:bg-neutral-50",
              )}
            >
              <span className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="role"
                  value={role}
                  checked={nilai.role === role}
                  onChange={() => ubah("role")(role)}
                  className="accent-brand"
                />
                {ROLE_LABEL[role]}
              </span>
              <span className="text-neutral-600">{KETERANGAN_ROLE[role]}</span>
            </label>
          ))}
        </div>
        <FieldError id="role-error" message={err?.role?.[0]} />
      </fieldset>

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
