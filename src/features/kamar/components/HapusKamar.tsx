"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

import { hapusKamar } from "../server/kamar-actions";

function FormHapus({ kamar, onClose }: { kamar: { id: string; nomor: string }; onClose: () => void }) {
  // Berhasil = redirect ke daftar kamar, jadi state hanya berisi error.
  const [state, formAction, pending] = useActionState(hapusKamar, null);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm text-neutral-600">
        Data dan semua foto kamar <strong>{kamar.nomor}</strong> akan dihapus permanen.
      </p>
      {state && !state.ok && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <input type="hidden" name="kamarId" value={kamar.id} />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Menghapus..." : "Hapus kamar"}
        </Button>
      </div>
    </form>
  );
}

export function HapusKamar({ kamar }: { kamar: { id: string; nomor: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Hapus kamar
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Hapus kamar ${kamar.nomor}?`}>
        <FormHapus kamar={kamar} onClose={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
