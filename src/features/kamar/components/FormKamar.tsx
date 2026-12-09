"use client";

import type { TipeKamar } from "@prisma/client";
import Link from "next/link";
import { useActionState, useState } from "react";

import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import type { ActionResult } from "@/types/action-result";

import { bersihkanHarga, FASILITAS_MAKS, TIPE_KAMAR, TIPE_KAMAR_LABEL } from "../schemas/kamar-schema";

type Nilai = { nomor: string; tipe: TipeKamar | ""; harga: string; fasilitas: string; deskripsi: string };

type Props = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  /** Diisi saat mengubah kamar; kosong saat membuat kamar baru. */
  kamar?: { id: string; nomor: string; tipe: TipeKamar; harga: number; fasilitas: string[]; deskripsi: string | null };
  batalHref: string;
};

function nilaiAwal(kamar: Props["kamar"]): Nilai {
  if (!kamar) return { nomor: "", tipe: "", harga: "", fasilitas: "", deskripsi: "" };
  return {
    nomor: kamar.nomor,
    tipe: kamar.tipe,
    harga: String(kamar.harga),
    fasilitas: kamar.fasilitas.join("\n"),
    deskripsi: kamar.deskripsi ?? "",
  };
}

export function FormKamar({ action, kamar, batalHref }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  // Input dikontrol agar isian tidak hilang saat server mengembalikan error.
  const [nilai, setNilai] = useState<Nilai>(() => nilaiAwal(kamar));
  const ubah = (field: keyof Nilai) => (value: string) => setNilai((v) => ({ ...v, [field]: value }));

  const err = state && !state.ok ? state.fieldErrors : undefined;
  const hargaAngka = Number(bersihkanHarga(nilai.harga));
  const modeUbah = Boolean(kamar);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {state && !state.ok && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-md bg-brand-soft px-3 py-2.5 text-sm text-brand">
          {state.message}
        </p>
      )}

      {kamar && <input type="hidden" name="kamarId" value={kamar.id} />}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nomor">Nomor kamar</Label>
          <Input
            id="nomor"
            name="nomor"
            autoComplete="off"
            placeholder="mis. A1 atau 12"
            value={nilai.nomor}
            onChange={(e) => ubah("nomor")(e.target.value)}
            aria-invalid={err?.nomor ? true : undefined}
            aria-describedby={err?.nomor ? "nomor-error" : undefined}
            disabled={pending}
            required
          />
          <FieldError id="nomor-error" message={err?.nomor?.[0]} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="harga">Harga sewa per bulan</Label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-neutral-500">Rp</span>
            <Input
              id="harga"
              name="harga"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1500000"
              className="pl-10"
              value={nilai.harga}
              onChange={(e) => ubah("harga")(e.target.value)}
              aria-invalid={err?.harga ? true : undefined}
              aria-describedby={err?.harga ? "harga-error" : "harga-info"}
              disabled={pending}
              required
            />
          </div>
          {err?.harga ? (
            <FieldError id="harga-error" message={err.harga[0]} />
          ) : (
            <p id="harga-info" className="text-sm text-neutral-600">
              {Number.isInteger(hargaAngka) && hargaAngka > 0
                ? `${formatRupiah(hargaAngka)} per bulan`
                : "Tulis angka saja, mis. 1500000."}
            </p>
          )}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2" disabled={pending}>
        <legend className="text-sm font-medium text-neutral-800">Tipe kamar</legend>
        <div className="flex flex-wrap gap-2">
          {TIPE_KAMAR.map((tipe) => (
            <label
              key={tipe}
              className={cn(
                "flex h-11 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
                nilai.tipe === tipe ? "border-brand bg-brand-soft" : "border-neutral-300 bg-white hover:bg-neutral-50",
              )}
            >
              <input
                type="radio"
                name="tipe"
                value={tipe}
                checked={nilai.tipe === tipe}
                onChange={() => ubah("tipe")(tipe)}
                className="accent-brand"
              />
              {TIPE_KAMAR_LABEL[tipe]}
            </label>
          ))}
        </div>
        <FieldError id="tipe-error" message={err?.tipe?.[0]} />
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="fasilitas">Fasilitas</Label>
        <Textarea
          id="fasilitas"
          name="fasilitas"
          rows={5}
          placeholder={"Kasur\nLemari\nKamar mandi dalam"}
          value={nilai.fasilitas}
          onChange={(e) => ubah("fasilitas")(e.target.value)}
          aria-invalid={err?.fasilitas ? true : undefined}
          aria-describedby={err?.fasilitas ? "fasilitas-error" : "fasilitas-info"}
          disabled={pending}
        />
        {err?.fasilitas ? (
          <FieldError id="fasilitas-error" message={err.fasilitas[0]} />
        ) : (
          <p id="fasilitas-info" className="text-sm text-neutral-600">
            Satu fasilitas per baris, maksimal {FASILITAS_MAKS}.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="deskripsi">
          Deskripsi <span className="font-normal text-neutral-500">(opsional)</span>
        </Label>
        <Textarea
          id="deskripsi"
          name="deskripsi"
          rows={3}
          placeholder="Ukuran kamar, letak lantai, aturan khusus, dan sebagainya."
          value={nilai.deskripsi}
          onChange={(e) => ubah("deskripsi")(e.target.value)}
          aria-invalid={err?.deskripsi ? true : undefined}
          aria-describedby={err?.deskripsi ? "deskripsi-error" : undefined}
          disabled={pending}
        />
        <FieldError id="deskripsi-error" message={err?.deskripsi?.[0]} />
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : modeUbah ? "Simpan perubahan" : "Simpan dan lanjut ke foto"}
        </Button>
        <Link href={batalHref} className={buttonStyles({ variant: "secondary" })}>
          {modeUbah ? "Kembali" : "Batal"}
        </Link>
      </div>
    </form>
  );
}
