"use client";

import Image from "next/image";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FieldError } from "@/components/ui/FieldError";
import { Label } from "@/components/ui/Label";

import { FOTO_KAMAR_MAKS } from "../schemas/kamar-schema";
import { hapusFotoKamar, tambahFotoKamar } from "../server/kamar-actions";

type Foto = { id: string; url: string };
type Props = { kamar: { id: string; nomor: string }; foto: Foto[] };

const UKURAN_MAKS = 5 * 1024 * 1024;

function FormTambahFoto({ kamarId }: { kamarId: string }) {
  const [state, formAction, pending] = useActionState(tambahFotoKamar, null);
  // Cek ukuran di browser hanya untuk umpan balik cepat; server tetap memeriksa ulang.
  const [errorLokal, setErrorLokal] = useState<string>();

  const error = errorLokal ?? (state && !state.ok ? state.error : undefined);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        const file = (e.currentTarget.elements.namedItem("foto") as HTMLInputElement).files?.[0];
        if (!file) {
          e.preventDefault();
          setErrorLokal("Pilih foto terlebih dahulu.");
        } else if (file.size > UKURAN_MAKS) {
          e.preventDefault();
          setErrorLokal("Ukuran foto maksimal 5 MB.");
        }
      }}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="kamarId" value={kamarId} />
      <Label htmlFor="foto">Tambah foto</Label>
      <div className="flex flex-wrap items-center gap-3">
        <input
          id="foto"
          name="foto"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={() => setErrorLokal(undefined)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "foto-error" : "foto-info"}
          disabled={pending}
          className="max-w-full text-sm file:mr-3 file:h-9 file:rounded-md file:border file:border-neutral-300 file:bg-white file:px-3 file:text-sm file:font-medium hover:file:bg-neutral-100"
        />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Mengunggah..." : "Unggah"}
        </Button>
      </div>
      {error ? (
        <FieldError id="foto-error" message={error} />
      ) : (
        <p id="foto-info" className="text-sm text-neutral-600">
          JPG, PNG, atau WebP, maksimal 5 MB. Foto pertama jadi foto utama.
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm text-brand">
          {state.message}
        </p>
      )}
    </form>
  );
}

function TombolHapusFoto({ kamarId, foto, nomor }: { kamarId: string; foto: Foto; nomor: number }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(hapusFotoKamar, null);

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Hapus<span className="sr-only"> foto {nomor}</span>
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Hapus foto ${nomor}?`}>
        <form action={formAction} className="flex flex-col gap-5">
          <div className="relative aspect-4/3 overflow-hidden rounded-md bg-neutral-100">
            <Image src={foto.url} alt="" fill sizes="400px" className="object-cover" />
          </div>
          {state && !state.ok && (
            <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger">
              {state.error}
            </p>
          )}
          <input type="hidden" name="kamarId" value={kamarId} />
          <input type="hidden" name="fotoId" value={foto.id} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              Batal
            </Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? "Menghapus..." : "Hapus foto"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

export function KelolaFotoKamar({ kamar, foto }: Props) {
  const penuh = foto.length >= FOTO_KAMAR_MAKS;

  return (
    <div className="flex flex-col gap-5">
      {foto.length === 0 ? (
        <p className="rounded-md border border-dashed border-neutral-300 px-4 py-6 text-sm text-neutral-600">
          Belum ada foto. Calon penghuni akan melihat kamar ini tanpa gambar sampai foto ditambahkan.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {foto.map((f, i) => (
            <li key={f.id} className="flex flex-col gap-2">
              <div className="relative aspect-4/3 overflow-hidden rounded-md bg-neutral-100">
                <Image
                  src={f.url}
                  alt={`Foto ${i + 1} kamar ${kamar.nomor}`}
                  fill
                  sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw"
                  className="object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-neutral-600">{i === 0 ? "Foto utama" : `Foto ${i + 1}`}</span>
                <TombolHapusFoto kamarId={kamar.id} foto={f} nomor={i + 1} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {penuh ? (
        <p className="text-sm text-neutral-600">
          Sudah {FOTO_KAMAR_MAKS} foto, batas maksimal. Hapus salah satu untuk menambah foto baru.
        </p>
      ) : (
        <FormTambahFoto kamarId={kamar.id} />
      )}
    </div>
  );
}
