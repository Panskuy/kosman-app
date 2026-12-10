"use client";

import { useActionState, useState } from "react";

import { InfoLoginSalin } from "@/components/shared/InfoLoginSalin";
import { PasswordBaruField } from "@/components/shared/PasswordBaruField";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

import { PASSWORD_MIN } from "../schemas/pengguna-schema";
import { resetPassword, ubahStatusAkun } from "../server/pengguna-actions";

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

/** Tombol aksi untuk satu baris akun (Penjaga / Penghuni). */
export function AksiPengguna({ user, size = "md" }: Props & { size?: "md" | "sm" }) {
  const [dialog, setDialog] = useState<"reset" | "status" | null>(null);
  const tutup = () => setDialog(null);

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size={size} onClick={() => setDialog("reset")}>
        Reset password
      </Button>
      <Button variant="secondary" size={size} onClick={() => setDialog("status")}>
        {user.banned ? "Aktifkan" : "Nonaktifkan"}
      </Button>

      <Dialog open={dialog === "reset"} onClose={tutup} title="Reset password">
        <DialogResetPassword user={user} onClose={tutup} />
      </Dialog>
      <Dialog
        open={dialog === "status"}
        onClose={tutup}
        title={user.banned ? "Aktifkan akun?" : "Nonaktifkan akun?"}
      >
        <DialogUbahStatus user={user} onClose={tutup} />
      </Dialog>
    </div>
  );
}
