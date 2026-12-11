"use client";

import { startTransition, useActionState, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { perkecilFoto } from "@/lib/perkecil-foto";

import { FOTO_KOMPLAIN_MAKS } from "../schemas/komplain-schema";
import { buatKomplain } from "../server/komplain-actions";

const UKURAN_MAKS = 5 * 1024 * 1024;
/** Total foto satu kiriman. Batas body Server Action 6 MB (next.config.ts), sisanya untuk isian lain. */
const TOTAL_MAKS = 5.5 * 1024 * 1024;

function PilihanJenis({
  value,
  judul,
  keterangan,
  defaultChecked,
  disabled,
  describedBy,
}: {
  value: "KAMAR" | "UMUM";
  judul: string;
  keterangan: string;
  defaultChecked: boolean;
  disabled?: boolean;
  describedBy?: string;
}) {
  return (
    <label
      className={cn(
        "flex gap-3 rounded-[10px] border border-garis-input bg-permukaan p-4",
        "has-checked:border-brand has-checked:bg-segmen",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand",
        // Tanpa opacity: teks pilihan nonaktif tetap harus lolos kontras.
        disabled ? "cursor-not-allowed bg-segmen" : "cursor-pointer",
      )}
    >
      <input
        type="radio"
        name="jenis"
        value={value}
        defaultChecked={defaultChecked}
        disabled={disabled}
        aria-describedby={describedBy}
        className="mt-1 size-4 shrink-0 accent-brand"
      />
      <span className="flex flex-col gap-0.5">
        <span className="font-semibold">{judul}</span>
        <span className="text-sm text-redup">{keterangan}</span>
      </span>
    </label>
  );
}

/** Form buat komplain penghuni. Kamar diisi server dari data hunian, tidak dipilih di sini. */
export function FormKomplain({ kamarNomor }: { kamarNomor: string | null }) {
  const [state, formAction, pending] = useActionState(buatKomplain, null);
  const [namaFoto, setNamaFoto] = useState<string[]>([]);
  const [errorFoto, setErrorFoto] = useState<string>();
  const [menyiapkan, setMenyiapkan] = useState(false);
  const sibuk = pending || menyiapkan;
  const id = useId();

  const err = state && !state.ok ? state.fieldErrors : undefined;
  const errorUmum = state && !state.ok && !err ? state.error : undefined;
  const fotoError = errorFoto ?? err?.foto?.[0];

  return (
    <form
      noValidate
      // Dikirim manual agar isian dan foto yang dipilih tidak hilang saat server mengembalikan error.
      onSubmit={async (e) => {
        e.preventDefault();
        if (sibuk) return;
        const fd = new FormData(e.currentTarget);
        const asli = fd.getAll("foto").filter((f): f is File => f instanceof File && f.size > 0);
        if (asli.length > FOTO_KOMPLAIN_MAKS) {
          setErrorFoto(`Maksimal ${FOTO_KOMPLAIN_MAKS} foto. Pilih ulang fotonya.`);
          return;
        }

        setMenyiapkan(true);
        const foto = await Promise.all(asli.map(perkecilFoto));
        setMenyiapkan(false);
        if (foto.some((f) => f.size > UKURAN_MAKS)) {
          setErrorFoto("Ada foto yang lebih dari 5 MB. Pilih foto yang lebih kecil.");
          return;
        }
        if (foto.reduce((n, f) => n + f.size, 0) > TOTAL_MAKS) {
          setErrorFoto("Ukuran semua foto terlalu besar. Kurangi jumlah fotonya.");
          return;
        }
        fd.delete("foto");
        for (const f of foto) fd.append("foto", f);
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-6"
    >
      {errorUmum && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {errorUmum}
        </p>
      )}

      <fieldset className="flex flex-col gap-2" disabled={sibuk}>
        <legend className="mb-2 text-sm font-semibold">Masalahnya di mana?</legend>
        <PilihanJenis
          value="KAMAR"
          judul={kamarNomor ? `Fasilitas kamar ${kamarNomor}` : "Fasilitas kamar"}
          keterangan={
            kamarNomor
              ? "Misalnya AC tidak dingin, lampu mati, atau kran bocor di kamar kamu."
              : "Belum bisa dipilih karena kamu belum tercatat menempati kamar."
          }
          defaultChecked={Boolean(kamarNomor)}
          disabled={!kamarNomor}
          describedBy={err?.jenis ? `${id}-jenis-error` : undefined}
        />
        <PilihanJenis
          value="UMUM"
          judul="Area bersama"
          keterangan="Misalnya selokan tersumbat, lampu lorong mati, atau dapur bersama."
          defaultChecked={!kamarNomor}
          describedBy={err?.jenis ? `${id}-jenis-error` : undefined}
        />
        <FieldError id={`${id}-jenis-error`} message={err?.jenis?.[0]} />
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-judul`}>Judul singkat</Label>
        <Input
          id={`${id}-judul`}
          name="judul"
          maxLength={100}
          required
          placeholder="mis. AC tidak dingin sejak kemarin"
          disabled={sibuk}
          aria-invalid={err?.judul ? true : undefined}
          aria-describedby={err?.judul ? `${id}-judul-error` : undefined}
        />
        <FieldError id={`${id}-judul-error`} message={err?.judul?.[0]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-deskripsi`}>Ceritakan masalahnya</Label>
        <Textarea
          id={`${id}-deskripsi`}
          name="deskripsi"
          rows={5}
          maxLength={1000}
          required
          placeholder="Sejak kapan, seberapa parah, dan kapan petugas bisa masuk kamar."
          disabled={sibuk}
          aria-invalid={err?.deskripsi ? true : undefined}
          aria-describedby={err?.deskripsi ? `${id}-deskripsi-error` : undefined}
        />
        <FieldError id={`${id}-deskripsi-error`} message={err?.deskripsi?.[0]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold" id={`${id}-foto-label`}>
          Foto (tidak wajib)
        </span>
        <label
          htmlFor={`${id}-foto`}
          className="flex cursor-pointer flex-col gap-1 rounded-[10px] border border-dashed border-garis-input bg-latar px-4 py-3.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
        >
          <span className="font-semibold break-all">
            {namaFoto.length ? namaFoto.join(", ") : "Pilih foto kerusakan"}
          </span>
          <span className="text-sm text-redup">
            {namaFoto.length
              ? "Ketuk untuk ganti foto."
              : `Maksimal ${FOTO_KOMPLAIN_MAKS} foto JPG, PNG, atau WEBP, masing-masing 5 MB.`}
          </span>
          <input
            id={`${id}-foto`}
            name="foto"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={sibuk}
            aria-labelledby={`${id}-foto-label`}
            aria-invalid={fotoError ? true : undefined}
            aria-describedby={fotoError ? `${id}-foto-error` : undefined}
            onChange={(e) => {
              setErrorFoto(undefined);
              setNamaFoto(Array.from(e.currentTarget.files ?? [], (f) => f.name));
            }}
          />
        </label>
        <FieldError id={`${id}-foto-error`} message={fotoError} />
      </div>

      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={sibuk} className="w-full sm:w-auto sm:self-start">
          {menyiapkan ? "Menyiapkan foto..." : pending ? "Mengirim..." : "Kirim komplain"}
        </Button>
        <p className="text-sm text-redup">Komplain hanya bisa dibaca pemilik, penjaga kos, dan kamu.</p>
      </div>
    </form>
  );
}
