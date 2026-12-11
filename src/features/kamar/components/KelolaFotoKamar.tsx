"use client";

import Image from "next/image";
import { startTransition, useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FieldError } from "@/components/ui/FieldError";
import { perkecilFoto } from "@/lib/perkecil-foto";

import { FOTO_KAMAR_MAKS } from "../schemas/kamar-schema";
import { hapusFotoKamar, tambahFotoKamar } from "../server/kamar-actions";

type Foto = { id: string; url: string };
type Props = { kamar: { id: string; nomor: string }; foto: Foto[] };

const UKURAN_MAKS = 5 * 1024 * 1024;

function FormTambahFoto({ kamarId }: { kamarId: string }) {
  const [state, formAction, pending] = useActionState(tambahFotoKamar, null);
  // Cek ukuran di browser hanya untuk umpan balik cepat; server tetap memeriksa ulang.
  const [errorLokal, setErrorLokal] = useState<string>();
  const [namaFile, setNamaFile] = useState<string>();
  const [menyiapkan, setMenyiapkan] = useState(false);
  const sibuk = pending || menyiapkan;

  const error = errorLokal ?? (state && !state.ok ? state.error : undefined);

  return (
    <form
      // Dikirim manual karena foto diperkecil dulu sebelum diunggah.
      onSubmit={async (e) => {
        e.preventDefault();
        if (sibuk) return;
        const form = e.currentTarget;
        const fd = new FormData(form);
        const asli = fd.get("foto");
        if (!(asli instanceof File) || asli.size === 0) {
          setErrorLokal("Pilih foto terlebih dahulu.");
          return;
        }

        setMenyiapkan(true);
        const file = await perkecilFoto(asli);
        setMenyiapkan(false);
        if (file.size > UKURAN_MAKS) {
          setErrorLokal("Ukuran foto maksimal 5 MB.");
          return;
        }
        fd.set("foto", file);
        startTransition(() => formAction(fd));
        form.reset();
        setNamaFile(undefined);
      }}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="kamarId" value={kamarId} />
      <label
        htmlFor="foto"
        className="flex cursor-pointer flex-col gap-1 rounded-[10px] border border-dashed border-garis-input bg-latar px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
      >
        <span className="font-semibold break-all">{namaFile ?? "Pilih foto kamar"}</span>
        <span id="foto-info" className="text-sm text-redup">
          {namaFile ? "Ketuk untuk ganti file." : "JPG, PNG, atau WebP, maksimal 5 MB. Foto pertama jadi foto utama."}
        </span>
        <input
          id="foto"
          name="foto"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            setErrorLokal(undefined);
            setNamaFile(e.currentTarget.files?.[0]?.name);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "foto-error" : "foto-info"}
          disabled={sibuk}
          className="sr-only"
        />
      </label>
      {error && <FieldError id="foto-error" message={error} />}
      <div>
        <Button type="submit" variant="secondary" disabled={sibuk}>
          {menyiapkan ? "Menyiapkan foto..." : pending ? "Mengunggah..." : "Unggah foto"}
        </Button>
      </div>
      {state?.ok && (
        <p role="status" className="text-sm text-ok">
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
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Hapus<span className="sr-only"> foto {nomor}</span>
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Hapus foto ${nomor}?`}>
        <form action={formAction} className="flex flex-col gap-5">
          <div className="relative aspect-4/3 overflow-hidden rounded-[10px] bg-foto">
            <Image src={foto.url} alt="" fill sizes="400px" className="object-cover" />
          </div>
          {state && !state.ok && (
            <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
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
        <p className="rounded-[10px] border border-dashed border-garis-input px-4 py-8 text-center text-sm text-redup">
          Belum ada foto. Calon penghuni akan melihat kamar ini tanpa gambar sampai foto ditambahkan.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {foto.map((f, i) => (
            <li key={f.id} className="flex flex-col gap-2">
              <div className="relative aspect-4/3 overflow-hidden rounded-[10px] bg-foto">
                <span
                  className={
                    i === 0
                      ? "absolute top-2 left-2 z-10 rounded-[6px] bg-brand px-2 py-0.5 text-xs font-semibold text-white"
                      : "absolute top-2 left-2 z-10 rounded-[6px] bg-tinta/75 px-2 py-0.5 text-xs font-medium text-white"
                  }
                >
                  {i === 0 ? "Foto utama" : i + 1}
                </span>
                <Image
                  src={f.url}
                  alt={`Foto ${i + 1} kamar ${kamar.nomor}`}
                  fill
                  sizes="(min-width: 1024px) 280px, (min-width: 640px) 30vw, 45vw"
                  className="object-cover"
                />
              </div>
              <TombolHapusFoto kamarId={kamar.id} foto={f} nomor={i + 1} />
            </li>
          ))}
        </ul>
      )}

      {penuh ? (
        <p className="text-sm text-redup">
          Sudah {FOTO_KAMAR_MAKS} foto, batas maksimal. Hapus salah satu untuk menambah foto baru.
        </p>
      ) : (
        <FormTambahFoto kamarId={kamar.id} />
      )}
    </div>
  );
}
