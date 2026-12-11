"use client";

import { startTransition, useActionState, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { perkecilFoto } from "@/lib/perkecil-foto";

import { unggahBuktiBayar } from "../server/pembayaran-actions";

const UKURAN_MAKS = 5 * 1024 * 1024;

/** Kotak unggah bukti transfer + tombol kirim (DESIGN.md §6.2 dan §6.9). */
export function FormUnggahBukti({ tagihanId }: { tagihanId: string }) {
  const [state, formAction, pending] = useActionState(unggahBuktiBayar, null);
  const [namaFile, setNamaFile] = useState<string>();
  const [errorLokal, setErrorLokal] = useState<string>();
  const [menyiapkan, setMenyiapkan] = useState(false);
  const sibuk = pending || menyiapkan;
  const id = useId();

  const errorServer = state && !state.ok ? (state.fieldErrors?.bukti?.[0] ?? state.error) : undefined;
  const error = errorLokal ?? errorServer;

  if (state?.ok) {
    return (
      <p role="status" className="rounded-[10px] bg-warn-soft px-3 py-2.5 text-sm text-warn">
        {state.message}
      </p>
    );
  }

  return (
    <form
      noValidate
      // Dikirim manual agar file yang dipilih tidak di-reset saat server mengembalikan error.
      onSubmit={async (e) => {
        e.preventDefault();
        if (sibuk) return;
        const fd = new FormData(e.currentTarget);
        const asli = fd.get("bukti");
        if (!(asli instanceof File) || asli.size === 0) {
          setErrorLokal("Pilih foto atau PDF bukti transfer dulu.");
          return;
        }

        setMenyiapkan(true);
        const file = await perkecilFoto(asli);
        setMenyiapkan(false);
        if (file.size > UKURAN_MAKS) {
          setErrorLokal("File lebih dari 5 MB. Pilih file yang lebih kecil.");
          return;
        }
        fd.set("bukti", file);
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="tagihanId" value={tagihanId} />
      <label
        htmlFor={`${id}-bukti`}
        className="flex cursor-pointer flex-col gap-1 rounded-[10px] border border-dashed border-garis-input bg-latar px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
      >
        <span className="font-semibold break-all">{namaFile ?? "Pilih bukti transfer"}</span>
        <span className="text-sm text-redup">
          {namaFile ? "Ketuk untuk ganti file." : "Foto JPG, PNG, WEBP atau PDF, maksimal 5 MB."}
        </span>
        <input
          id={`${id}-bukti`}
          name="bukti"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          disabled={sibuk}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => {
            setErrorLokal(undefined);
            setNamaFile(e.currentTarget.files?.[0]?.name);
          }}
        />
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" disabled={sibuk} className="w-full sm:w-auto">
        {menyiapkan ? "Menyiapkan foto..." : pending ? "Mengirim..." : "Kirim bukti bayar"}
      </Button>
    </form>
  );
}
