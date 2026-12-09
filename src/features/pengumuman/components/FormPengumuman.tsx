"use client";

import { startTransition, useActionState, useEffect, useId, useRef } from "react";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";

import { ISI_MAKS, JUDUL_MAKS } from "../schemas/pengumuman-schema";
import { buatPengumuman } from "../server/pengumuman-actions";

/** Form tulis pengumuman (Pemilik & Penjaga). Isian dikosongkan hanya setelah berhasil diterbitkan. */
export function FormPengumuman() {
  const [state, formAction, pending] = useActionState(buatPengumuman, null);
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();
  const err = state && !state.ok ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      // Dikirim manual agar isian tidak dikosongkan React saat server mengembalikan error.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-4 rounded-[14px] border border-garis bg-permukaan p-4 sm:p-5"
    >
      {state?.ok && (
        <p role="status" className="rounded-[10px] bg-ok-soft px-3 py-2.5 text-sm text-ok">
          {state.message}
        </p>
      )}
      {state && !state.ok && !err?.judul && !err?.isi && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-judul`}>Judul</Label>
        <Input
          id={`${id}-judul`}
          name="judul"
          required
          minLength={5}
          maxLength={JUDUL_MAKS}
          placeholder="mis. Pemadaman air hari Sabtu"
          disabled={pending}
          aria-invalid={err?.judul ? true : undefined}
          aria-describedby={err?.judul ? `${id}-judul-error` : undefined}
        />
        <FieldError id={`${id}-judul-error`} message={err?.judul?.[0]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-isi`}>Isi pengumuman</Label>
        <Textarea
          id={`${id}-isi`}
          name="isi"
          rows={6}
          required
          minLength={10}
          maxLength={ISI_MAKS}
          placeholder="Tulis apa yang terjadi, kapan, dan apa yang perlu dilakukan penghuni."
          disabled={pending}
          aria-invalid={err?.isi ? true : undefined}
          aria-describedby={err?.isi ? `${id}-isi-error` : `${id}-isi-info`}
        />
        <p id={`${id}-isi-info`} className="text-sm text-redup">
          Maksimal {ISI_MAKS} karakter. Baris baru ikut ditampilkan.
        </p>
        <FieldError id={`${id}-isi-error`} message={err?.isi?.[0]} />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <Button type="submit" disabled={pending} className="sm:self-start">
          {pending ? "Menerbitkan..." : "Terbitkan pengumuman"}
        </Button>
        <p className="text-sm text-redup">Langsung terlihat oleh semua penghuni dan tidak bisa diubah setelah diterbitkan.</p>
      </div>
    </form>
  );
}
