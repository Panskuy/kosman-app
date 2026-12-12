"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";

import { Ikon } from "@/components/shared/Ikon";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";

import { ISI_MAKS, JUDUL_MAKS } from "../schemas/pengumuman-schema";
import { buatPengumuman } from "../server/pengumuman-actions";

/** Form tulis pengumuman (Pemilik & Penjaga). Isian dikosongkan hanya setelah berhasil diterbitkan. */
export function FormPengumuman() {
  const [state, formAction, pending] = useActionState(buatPengumuman, null);
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();
  const err = state && !state.ok ? state.fieldErrors : undefined;
  // Salinan isian hanya untuk pratinjau; input tetap tidak dikendalikan.
  const [draf, setDraf] = useState({ judul: "", isi: "" });

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      onInput={(e) => {
        const fd = new FormData(e.currentTarget);
        setDraf({ judul: String(fd.get("judul") ?? ""), isi: String(fd.get("isi") ?? "") });
      }}
      onReset={() => setDraf({ judul: "", isi: "" })}
      // Dikirim manual agar isian tidak dikosongkan React saat server mengembalikan error.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-4 rounded-[20px] border border-garis bg-permukaan p-4 sm:p-5"
    >
      <div className="flex items-center gap-3 border-b border-dashed border-garis-input pb-3">
        <Ikon nama="toa" />
        <h2 id="tulis-judul" className="font-display text-xl">
          Tulis pengumuman
        </h2>
      </div>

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
        <p id={`${id}-isi-info`} className="flex justify-between gap-3 text-sm text-redup">
          <span>Baris baru ikut ditampilkan.</span>
          <span className="shrink-0 tabular-nums">
            {draf.isi.length} / {ISI_MAKS} karakter
          </span>
        </p>
        <FieldError id={`${id}-isi-error`} message={err?.isi?.[0]} />
      </div>

      <div className="rounded-[14px] bg-segmen p-3">
        <p className="text-[13px] leading-[19px] text-redup">Pratinjau di halaman penghuni</p>
        <div className="mt-2 rounded-[14px] bg-permukaan p-4">
          <p className={cn("font-semibold break-words", !draf.judul && "text-redup")}>{draf.judul || "Judul pengumuman"}</p>
          <p className={cn("mt-1 text-[15px] leading-[22px] break-words whitespace-pre-line", !draf.isi && "text-redup")}>
            {draf.isi || "Isi pengumuman akan tampil di sini."}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Menerbitkan..." : "Terbitkan pengumuman"}
        </Button>
        <p className="text-center text-sm text-redup">
          Langsung terlihat oleh semua penghuni dan tidak bisa diubah setelah diterbitkan.
        </p>
      </div>
    </form>
  );
}
