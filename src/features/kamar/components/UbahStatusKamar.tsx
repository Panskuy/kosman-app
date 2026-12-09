"use client";

import type { StatusKamar } from "@prisma/client";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FieldError } from "@/components/ui/FieldError";
import { cn } from "@/lib/cn";

import { STATUS_KAMAR, STATUS_KAMAR_LABEL } from "../schemas/kamar-schema";
import { ubahStatusKamar } from "../server/kamar-actions";

const KETERANGAN: Record<StatusKamar, string> = {
  KOSONG: "Siap ditempati dan tampil tersedia di halaman kamar.",
  TERBOOKING: "Sudah dipesan calon penghuni, belum ditempati.",
  TERISI: "Sedang ditempati penghuni.",
};

type Props = { kamar: { id: string; nomor: string; status: StatusKamar } };

function FormUbahStatus({ kamar, onClose }: Props & { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(ubahStatusKamar, null);
  const [pilihan, setPilihan] = useState<StatusKamar | "">("");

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
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {state && !state.ok && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      <input type="hidden" name="kamarId" value={kamar.id} />
      {/* status yang dilihat user saat membuka dialog, dicek ulang di server */}
      <input type="hidden" name="statusLama" value={kamar.status} />

      <fieldset className="flex flex-col gap-2" disabled={pending}>
        <legend className="sr-only">Status baru</legend>
        {STATUS_KAMAR.map((status) => {
          const sekarang = status === kamar.status;
          return (
            <label
              key={status}
              className={cn(
                "flex flex-col gap-0.5 rounded-md border p-3 text-sm",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
                sekarang
                  ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-500"
                  : pilihan === status
                    ? "cursor-pointer border-brand bg-brand-soft"
                    : "cursor-pointer border-neutral-300 bg-white hover:bg-neutral-50",
              )}
            >
              <span className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="statusBaru"
                  value={status}
                  checked={pilihan === status}
                  onChange={() => setPilihan(status)}
                  disabled={sekarang}
                  className="accent-brand"
                />
                {STATUS_KAMAR_LABEL[status]}
                {sekarang && <span className="font-normal">(status sekarang)</span>}
              </span>
              <span className={sekarang ? undefined : "text-neutral-600"}>{KETERANGAN[status]}</span>
            </label>
          );
        })}
        <FieldError id="statusBaru-error" message={state && !state.ok ? state.fieldErrors?.statusBaru?.[0] : undefined} />
      </fieldset>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" disabled={pending || !pilihan}>
          {pending ? "Menyimpan..." : "Ubah status"}
        </Button>
      </div>
    </form>
  );
}

export function UbahStatusKamar({ kamar, size = "md" }: Props & { size?: "md" | "sm" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" size={size} onClick={() => setOpen(true)}>
        Ubah status
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Status kamar ${kamar.nomor}`}>
        <FormUbahStatus kamar={kamar} onClose={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
