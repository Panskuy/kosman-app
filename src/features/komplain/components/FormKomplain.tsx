"use client";

import Image from "next/image";
import { startTransition, useActionState, useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { PelatKamar } from "@/components/ui/PelatKamar";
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
  nomor,
}: {
  value: "KAMAR" | "UMUM";
  judul: string;
  keterangan: string;
  defaultChecked: boolean;
  disabled?: boolean;
  describedBy?: string;
  /** Nomor kamar, tampil sebagai pelat di samping judul. */
  nomor?: string | null;
}) {
  return (
    <label
      className={cn(
        "flex gap-3 rounded-[20px] border border-garis-input bg-permukaan p-4 transition duration-150",
        "has-checked:border-brand has-checked:bg-brand-soft has-checked:ring-1 has-checked:ring-brand",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand",
        // Tanpa opacity: teks pilihan nonaktif tetap harus lolos kontras.
        disabled ? "cursor-not-allowed bg-segmen" : "cursor-pointer hover:border-brand active:scale-[0.98]",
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
      <span className="flex flex-col items-start gap-1">
        <span className="flex flex-wrap items-center gap-2 font-semibold">
          {judul}
          {nomor && <PelatKamar nomor={nomor} />}
        </span>
        <span className="text-sm text-redup">{keterangan}</span>
      </span>
    </label>
  );
}

/** Form buat komplain penghuni. Kamar diisi server dari data hunian, tidak dipilih di sini. */
export function FormKomplain({ kamarNomor }: { kamarNomor: string | null }) {
  const [state, formAction, pending] = useActionState(buatKomplain, null);
  const [pratinjau, setPratinjau] = useState<{ nama: string; url: string }[]>([]);
  const [panjang, setPanjang] = useState({ judul: 0, deskripsi: 0 });
  const [errorFoto, setErrorFoto] = useState<string>();
  const [menyiapkan, setMenyiapkan] = useState(false);
  const sibuk = pending || menyiapkan;
  const id = useId();

  const err = state && !state.ok ? state.fieldErrors : undefined;
  const errorUmum = state && !state.ok && !err ? state.error : undefined;
  const fotoError = errorFoto ?? err?.foto?.[0];

  // Alamat blob dilepas saat foto diganti atau form ditutup.
  useEffect(() => () => pratinjau.forEach((p) => URL.revokeObjectURL(p.url)), [pratinjau]);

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
      className="urut flex flex-col gap-7 [--jeda-awal:200ms]"
    >
      {errorUmum && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {errorUmum}
        </p>
      )}

      <fieldset disabled={sibuk}>
        <legend className="mb-2 text-sm font-semibold">Masalahnya di mana?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <PilihanJenis
            value="KAMAR"
            judul="Fasilitas kamar"
            nomor={kamarNomor}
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
        </div>
        <FieldError id={`${id}-jenis-error`} message={err?.jenis?.[0]} />
      </fieldset>

      <div className="flex flex-col gap-1.5 border-t border-garis pt-7">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor={`${id}-judul`}>Judul singkat</Label>
          <span aria-hidden="true" className="text-[13px] text-redup tabular-nums">{panjang.judul}/100</span>
        </div>
        <Input
          id={`${id}-judul`}
          name="judul"
          maxLength={100}
          onChange={(e) => {
            const n = e.currentTarget.value.length;
            setPanjang((p) => ({ ...p, judul: n }));
          }}
          required
          placeholder="mis. AC tidak dingin sejak kemarin"
          disabled={sibuk}
          aria-invalid={err?.judul ? true : undefined}
          aria-describedby={err?.judul ? `${id}-judul-error` : undefined}
        />
        <FieldError id={`${id}-judul-error`} message={err?.judul?.[0]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor={`${id}-deskripsi`}>Ceritakan masalahnya</Label>
          <span aria-hidden="true" className="text-[13px] text-redup tabular-nums">{panjang.deskripsi}/1000</span>
        </div>
        <Textarea
          id={`${id}-deskripsi`}
          name="deskripsi"
          rows={5}
          maxLength={1000}
          onChange={(e) => {
            const n = e.currentTarget.value.length;
            setPanjang((p) => ({ ...p, deskripsi: n }));
          }}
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
          className="group flex cursor-pointer flex-col items-center gap-2 rounded-[20px] border-2 border-dashed border-garis-input bg-latar px-4 py-6 text-center transition-colors duration-150 hover:border-brand hover:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
        >
          {pratinjau.length ? (
            <span className="urut grid w-full max-w-sm grid-cols-3 gap-3">
              {pratinjau.map((p) => (
                <span key={p.url} className="relative block aspect-square overflow-hidden rounded-[10px] bg-foto">
                  <Image src={p.url} alt={p.nama} fill unoptimized className="object-cover" />
                </span>
              ))}
            </span>
          ) : (
            <span className="flex size-12 items-center justify-center rounded-[10px] bg-segmen text-brand transition-transform duration-200 group-hover:-translate-y-1">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
                <path
                  d="M12 16V5m0 0-4.5 4.5M12 5l4.5 4.5M5 19h14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          )}
          <span className="font-semibold">{pratinjau.length ? "Ganti foto" : "Pilih foto kerusakan"}</span>
          <span className="text-sm text-redup">
            Maksimal {FOTO_KOMPLAIN_MAKS} foto JPG, PNG, atau WEBP, masing-masing 5 MB.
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
              const file = Array.from(e.currentTarget.files ?? []);
              setPratinjau(file.map((x) => ({ nama: x.name, url: URL.createObjectURL(x) })));
            }}
          />
        </label>
        <FieldError id={`${id}-foto-error`} message={fotoError} />
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-garis pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-redup">Komplain hanya bisa dibaca pemilik, penjaga kos, dan kamu.</p>
        <Button type="submit" disabled={sibuk} className="w-full sm:w-auto sm:px-8">
          {menyiapkan ? "Menyiapkan foto..." : pending ? "Mengirim..." : "Kirim komplain"}
        </Button>
      </div>
    </form>
  );
}
