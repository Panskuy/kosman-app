"use client";

import { useActionState } from "react";

import { tutupPengingat } from "../server/notifikasi-actions";

export function TombolTutupPengingat({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(tutupPengingat, null);
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-tinta underline underline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:text-redup"
      >
        {pending ? "Menutup..." : "Tutup pengingat"}
      </button>
      {state && !state.ok && (
        <span role="alert" className="text-sm text-danger">
          {state.error}
        </span>
      )}
    </form>
  );
}
