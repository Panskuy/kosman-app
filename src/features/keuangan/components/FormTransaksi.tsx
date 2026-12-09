"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";

import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { formatRupiah } from "@/lib/format";
import type { ActionResult } from "@/types/action-result";

import { JENIS_TRANSAKSI_LABEL, KETERANGAN_MAKS, uraiNominal } from "../schemas/keuangan-schema";

type Kategori = { id: string; nama: string; jenis: "PEMASUKAN" | "PENGELUARAN" };

type Props = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  kategori: Kategori[];
  batalHref: string;
  /** Tanggal hari ini (WIB) dari server, YYYY-MM-DD: nilai awal dan batas atas tanggal. */
  hariIni: string;
  awal?: { id: string; kategoriId: string; nominal: number; tanggal: string; keterangan: string | null };
};

/** Catat atau ubah transaksi manual. Jenis (pemasukan/pengeluaran) mengikuti kategori yang dipilih. */
export function FormTransaksi({ action, kategori, batalHref, hariIni, awal }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const [nominal, setNominal] = useState(awal ? String(awal.nominal) : "");
  const err = state && !state.ok ? state.fieldErrors : undefined;
  const angka = uraiNominal(nominal);

  const attr = (nama: string, info?: string) => ({
    id: nama,
    name: nama,
    "aria-invalid": err?.[nama] ? true : undefined,
    "aria-describedby": err?.[nama] ? `${nama}-error` : info,
    disabled: pending,
  });

  return (
    <form
      noValidate
      // Dikirim manual agar isian tidak dikosongkan React saat server mengembalikan error.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-5"
    >
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      {awal && <input type="hidden" name="transaksiId" value={awal.id} />}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="kategoriId">Kategori</Label>
        <Select {...attr("kategoriId", "kategoriId-info")} defaultValue={awal?.kategoriId ?? ""} required>
          <option value="" disabled>
            Pilih kategori
          </option>
          {(["PEMASUKAN", "PENGELUARAN"] as const).map((jenis) => (
            <optgroup key={jenis} label={JENIS_TRANSAKSI_LABEL[jenis]}>
              {kategori
                .filter((k) => k.jenis === jenis)
                .map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
            </optgroup>
          ))}
        </Select>
        <p id="kategoriId-info" className="text-sm text-redup">
          Sewa bulanan tercatat otomatis saat bukti bayar diterima, jadi tidak ada di daftar ini.
        </p>
        <FieldError id="kategoriId-error" message={err?.kategoriId?.[0]} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nominal">Nominal (rupiah)</Label>
          <Input
            {...attr("nominal", "nominal-info")}
            inputMode="numeric"
            autoComplete="off"
            placeholder="mis. 150000"
            value={nominal}
            onChange={(e) => setNominal(e.target.value)}
            required
          />
          <p id="nominal-info" className="text-sm text-redup" aria-live="polite">
            {angka ? formatRupiah(angka) : "Tulis angka saja, titik boleh."}
          </p>
          <FieldError id="nominal-error" message={err?.nominal?.[0]} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tanggal">Tanggal</Label>
          <Input {...attr("tanggal")} type="date" max={hariIni} defaultValue={awal?.tanggal ?? hariIni} required />
          <FieldError id="tanggal-error" message={err?.tanggal?.[0]} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="keterangan">Keterangan (tidak wajib)</Label>
        <Input
          {...attr("keterangan")}
          maxLength={KETERANGAN_MAKS}
          placeholder="mis. servis AC kamar A3"
          defaultValue={awal?.keterangan ?? ""}
        />
        <FieldError id="keterangan-error" message={err?.keterangan?.[0]} />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : awal ? "Simpan perubahan" : "Catat transaksi"}
        </Button>
        <Link href={batalHref} className={buttonStyles({ variant: "secondary" })}>
          Batal
        </Link>
      </div>
    </form>
  );
}
