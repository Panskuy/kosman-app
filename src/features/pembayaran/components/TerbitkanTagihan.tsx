"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

import { terbitkanTagihan } from "../server/pembayaran-actions";

function Konfirmasi({ periode, onClose }: { periode: { kunci: string; label: string }; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(terbitkanTagihan, null);

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status">{state.message}</p>
        <div className="flex justify-end">
          <Button onClick={onClose}>Selesai</Button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm">
        Setiap penghuni aktif mendapat tagihan {periode.label} sebesar harga kamarnya, dengan jatuh tempo sesuai
        tanggal masuknya. Penghuni yang sudah punya tagihan {periode.label} dilewati. Tagihan langsung terlihat di
        akun penghuni.
      </p>
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.fieldErrors?.periode?.[0] ?? state.error}
        </p>
      )}
      <input type="hidden" name="periode" value={periode.kunci} />
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Menerbitkan..." : "Terbitkan tagihan"}
        </Button>
      </div>
    </form>
  );
}

/** Tombol Pemilik untuk menerbitkan tagihan satu periode, dengan konfirmasi. */
export function TerbitkanTagihan({ periode }: { periode: { kunci: string; label: string } }) {
  const [terbuka, setTerbuka] = useState(false);
  const tutup = () => setTerbuka(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setTerbuka(true)}>
        Terbitkan tagihan {periode.label}
      </Button>
      <Dialog open={terbuka} onClose={tutup} title={`Terbitkan tagihan ${periode.label}?`}>
        <Konfirmasi key={periode.kunci} periode={periode} onClose={tutup} />
      </Dialog>
    </>
  );
}
