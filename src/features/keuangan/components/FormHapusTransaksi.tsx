"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/Button";

import { hapusTransaksi } from "../server/keuangan-actions";

/** Isi dialog konfirmasi hapus. Dialognya dipegang daftar, agar pesan berhasil tetap tampil setelah barisnya hilang. */
export function FormHapusTransaksi({ id, ringkasan, onClose }: { id: string; ringkasan: string; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(hapusTransaksi, null);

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
        {ringkasan}. Transaksi yang dihapus hilang dari daftar dan laporan bulanan, dan tidak bisa dikembalikan.
      </p>
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <input type="hidden" name="transaksiId" value={id} />
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Menghapus..." : "Hapus transaksi"}
        </Button>
      </div>
    </form>
  );
}
