"use client";

import { startTransition, useActionState, useState } from "react";

import { InfoLoginSalin } from "@/components/shared/InfoLoginSalin";
import { PasswordBaruField } from "@/components/shared/PasswordBaruField";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

import { FormGantiPassword } from "./FormGantiPassword";

import { PASSWORD_MIN } from "../schemas/pengguna-schema";
import { resetPassword, ubahAkun, ubahStatusAkun } from "../server/pengguna-actions";

type Props = {
  user: { id: string; name: string; email: string; banned: boolean | null };
};

function DialogResetPassword({ user, onClose }: Props & { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(resetPassword, null);
  const [password, setPassword] = useState("");

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm">
          {state.message} Sesi login lama akun ini sudah dikeluarkan.
        </p>
        <InfoLoginSalin email={user.email} password={password} />
        <div className="flex justify-end">
          <Button onClick={onClose}>Selesai</Button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <p className="text-sm">
        Password lama <strong>{user.name}</strong> tidak bisa dipakai lagi, dan akun ini akan
        dikeluarkan dari semua perangkat.
      </p>
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <input type="hidden" name="userId" value={user.id} />
      <PasswordBaruField
        panjangMin={PASSWORD_MIN}
        id={`password-${user.id}`}
        label="Password baru"
        value={password}
        onChange={setPassword}
        error={state && !state.ok ? state.fieldErrors?.password?.[0] : undefined}
        disabled={pending}
      />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Ganti password"}
        </Button>
      </div>
    </form>
  );
}

function DialogUbahStatus({ user, onClose }: Props & { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(ubahStatusAkun, null);
  const nonaktifkan = !user.banned;

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm">
          {state.message}
        </p>
        <div className="flex justify-end">
          <Button onClick={onClose}>Selesai</Button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm">
        {nonaktifkan ? (
          <>
            <strong>{user.name}</strong> tidak akan bisa masuk dan langsung dikeluarkan dari semua
            perangkat. Data dan riwayatnya tetap tersimpan, dan akun bisa diaktifkan kembali kapan saja.
          </>
        ) : (
          <>
            <strong>{user.name}</strong> akan bisa masuk lagi dengan password terakhirnya.
          </>
        )}
      </p>
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <input type="hidden" name="userId" value={user.id} />
      <input type="hidden" name="aksi" value={nonaktifkan ? "nonaktifkan" : "aktifkan"} />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant={nonaktifkan ? "danger" : "primary"} disabled={pending}>
          {pending ? "Menyimpan..." : nonaktifkan ? "Nonaktifkan akun" : "Aktifkan akun"}
        </Button>
      </div>
    </form>
  );
}

function DialogUbahAkun({ user, onClose }: Props & { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(ubahAkun, null);
  const err = state && !state.ok ? state.fieldErrors : undefined;

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm">{state.message}</p>
        <div className="flex justify-end">
          <Button onClick={onClose}>Selesai</Button>
        </div>
      </div>
    );
  }

  return (
    <form
      // onSubmit + startTransition (bukan action=): React 19 mengosongkan form setelah action,
      // sehingga isian hilang saat simpan gagal. Sama seperti FormPenghuni.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <input type="hidden" name="userId" value={user.id} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`nama-${user.id}`}>Nama</Label>
        <Input id={`nama-${user.id}`} name="name" defaultValue={user.name} disabled={pending} />
        {err?.name && <p className="text-sm text-danger">{err.name[0]}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`email-${user.id}`}>Email (dipakai untuk login)</Label>
        <Input id={`email-${user.id}`} name="email" type="email" defaultValue={user.email} disabled={pending} />
        {err?.email && <p className="text-sm text-danger">{err.email[0]}</p>}
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan"}
        </Button>
      </div>
    </form>
  );
}
/** Satu tombol "Ubah data" per baris akun. Reset password dan (non)aktifkan ada di dalam dialognya. */
export function AksiPengguna({
  user,
  size = "md",
  hanyaUbah = false,
  akunSendiri = false,
}: Props & { size?: "md" | "sm"; hanyaUbah?: boolean; akunSendiri?: boolean }) {
  const [buka, setBuka] = useState(false);
  const [tampilan, setTampilan] = useState<"ubah" | "reset" | "status" | "password">("ubah");

  const tutup = () => {
    setBuka(false);
    setTampilan("ubah");
  };
  const judul =
    tampilan === "password"
      ? "Ganti password"
      : tampilan === "reset"
      ? "Reset password"
      : tampilan === "status"
        ? user.banned
          ? "Aktifkan akun?"
          : "Nonaktifkan akun?"
        : "Ubah data akun";

  return (
    <>
      <Button variant="secondary" size={size} onClick={() => setBuka(true)}>
        Ubah data
      </Button>

      <Dialog open={buka} onClose={tutup} title={judul}>
        {tampilan === "ubah" && (
          <div className="flex flex-col gap-6">
            <DialogUbahAkun user={user} onClose={tutup} />
            {akunSendiri && (
              <div className="flex flex-col gap-3 border-t border-garis pt-5">
                <p className="text-sm font-semibold">Pengaturan lain</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setTampilan("password")}>
                    Ganti password
                  </Button>
                </div>
              </div>
            )}
            {!hanyaUbah && (
              <div className="flex flex-col gap-3 border-t border-garis pt-5">
                <p className="text-sm font-semibold">Pengaturan lain</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setTampilan("reset")}>
                    Reset password
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setTampilan("status")}>
                    {user.banned ? "Aktifkan akun" : "Nonaktifkan akun"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
        {tampilan === "password" && (
          <div className="flex flex-col gap-4">
            <FormGantiPassword />
            <div>
              <Button variant="secondary" onClick={() => setTampilan("ubah")}>
                Kembali
              </Button>
            </div>
          </div>
        )}
        {tampilan === "reset" && <DialogResetPassword user={user} onClose={tutup} />}
        {tampilan === "status" && <DialogUbahStatus user={user} onClose={tutup} />}
      </Dialog>
    </>
  );
}