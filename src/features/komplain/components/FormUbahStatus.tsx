"use client";

import type { StatusKomplain } from "@prisma/client";
import { useActionState, useId } from "react";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";

import { STATUS_KOMPLAIN_LABEL, statusBerikutnya } from "../schemas/komplain-schema";
import { ubahStatusKomplain } from "../server/komplain-actions";

/**
 * Ubah status penanganan (Pemilik & Penjaga). Status hanya maju, jadi pilihan yang tampil
 * hanya status sesudah status sekarang. Form tidak di-remount saat status berubah,
 * agar pesan berhasil tetap terlihat setelah halaman diperbarui.
 */
export function FormUbahStatus({ komplainId, status }: { komplainId: string; status: StatusKomplain }) {
  const [state, formAction, pending] = useActionState(ubahStatusKomplain, null);
  const id = useId();
  const pilihan = statusBerikutnya(status);
  const err = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <div className="flex flex-col gap-4">
      {state?.ok && (
        <p role="status" className="rounded-[10px] bg-ok-soft px-3 py-2.5 text-sm text-ok">
          {state.message}
        </p>
      )}
      {state && !state.ok && !err?.catatan && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}

      {pilihan.length === 0 ? (
        <p className="text-sm">Komplain ini sudah selesai ditangani.</p>
      ) : (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="komplainId" value={komplainId} />
          <input type="hidden" name="statusLama" value={status} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-status`}>Ubah status menjadi</Label>
            {/* key: pilihan ikut berganti setelah status berubah */}
            <Select key={status} id={`${id}-status`} name="statusBaru" defaultValue={pilihan[0]} disabled={pending}>
              {pilihan.map((s) => (
                <option key={s} value={s}>
                  {STATUS_KOMPLAIN_LABEL[s]}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-catatan`}>Catatan untuk penghuni (tidak wajib)</Label>
            <Textarea
              key={status}
              id={`${id}-catatan`}
              name="catatan"
              rows={3}
              maxLength={300}
              placeholder="mis. teknisi AC datang besok pagi"
              disabled={pending}
              aria-invalid={err?.catatan ? true : undefined}
              aria-describedby={err?.catatan ? `${id}-catatan-error` : `${id}-catatan-info`}
            />
            <p id={`${id}-catatan-info`} className="text-sm text-redup">
              Catatan tampil di riwayat yang dibaca pelapor.
            </p>
            <FieldError id={`${id}-catatan-error`} message={err?.catatan?.[0]} />
          </div>

          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan status"}
            </Button>
            <p className="text-sm text-redup">Status yang sudah disimpan tidak bisa dikembalikan.</p>
          </div>
        </form>
      )}
    </div>
  );
}
