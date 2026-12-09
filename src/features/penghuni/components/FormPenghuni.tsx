"use client";

import type { JenisIdentitas } from "@prisma/client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";

import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { gayaTautanKalimat } from "@/components/ui/tautan";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import type { ActionResult } from "@/types/action-result";

import { JENIS_IDENTITAS, JENIS_IDENTITAS_LABEL } from "../schemas/penghuni-schema";

const UKURAN_MAKS = 5 * 1024 * 1024;

type Akun = { id: string; name: string; email: string };
type Kamar = { id: string; nomor: string; status: "KOSONG" | "TERBOOKING" | "TERISI"; harga: number };

type DataAwal = {
  id: string;
  noHp: string;
  jenisIdentitas: JenisIdentitas;
  kontakDaruratNama: string;
  kontakDaruratHp: string;
  kontakDaruratHubungan: string | null;
  tanggalMasuk: string; // YYYY-MM-DD
};

type Props = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  batalHref: string;
  /** Tanggal hari ini (WIB) dari server, untuk nilai awal tanggal masuk. */
  hariIni: string;
} & (
  | { mode: "tambah"; akun: Akun[]; kamar: Kamar[]; akunTerpilih?: string }
  | { mode: "ubah"; penghuni: DataAwal }
);

/** Sama dengan hariJatuhTempoDari di server; hanya untuk ditampilkan. */
function jatuhTempo(tanggal: string): number | null {
  const hari = Number(tanggal.slice(8, 10));
  return hari >= 1 ? Math.min(hari, 28) : null;
}

export function FormPenghuni(props: Props) {
  const [state, formAction, pending] = useActionState(props.action, null);
  const awal = props.mode === "ubah" ? props.penghuni : undefined;
  const [tanggalMasuk, setTanggalMasuk] = useState(awal?.tanggalMasuk ?? props.hariIni);
  const [jenis, setJenis] = useState<JenisIdentitas | "">(awal?.jenisIdentitas ?? "");
  const [errorFile, setErrorFile] = useState<string>();
  const [namaFile, setNamaFile] = useState<string>();

  const err = state && !state.ok ? state.fieldErrors : undefined;
  const hariTempo = jatuhTempo(tanggalMasuk);
  const errFile = errorFile ?? err?.fotoIdentitas?.[0];

  const attr = (nama: string) => ({
    id: nama,
    name: nama,
    "aria-invalid": err?.[nama] ? true : undefined,
    "aria-describedby": err?.[nama] ? `${nama}-error` : undefined,
    disabled: pending,
  });

  return (
    <form
      noValidate
      // Dikirim manual (bukan prop action) agar isian, termasuk file yang dipilih,
      // tidak di-reset React saat server mengembalikan error.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const file = fd.get("fotoIdentitas");
        if (file instanceof File && file.size > UKURAN_MAKS) {
          setErrorFile("Ukuran file maksimal 5 MB.");
          return;
        }
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-6"
    >
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      {awal && <input type="hidden" name="penghuniId" value={awal.id} />}

      {props.mode === "tambah" && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 font-semibold">Akun dan kamar</legend>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="userId">Akun penghuni</Label>
            <Select {...attr("userId")} defaultValue={props.akunTerpilih ?? ""} required>
              <option value="" disabled>
                Pilih akun
              </option>
              {props.akun.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.email})
                </option>
              ))}
            </Select>
            <FieldError id="userId-error" message={err?.userId?.[0]} />
            <p className="text-sm text-redup">
              Akun yang dipakai penghuni untuk login. Belum ada?{" "}
              <Link href="/admin/pengguna/baru" className={gayaTautanKalimat}>
                Buat akun penghuni
              </Link>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kamarId">Kamar</Label>
              <Select {...attr("kamarId")} defaultValue="" required>
                <option value="" disabled>
                  Pilih kamar
                </option>
                {props.kamar.map((k) => (
                  <option key={k.id} value={k.id}>
                    Kamar {k.nomor} · {formatRupiah(k.harga)}
                    {k.status === "TERBOOKING" ? " · terbooking" : ""}
                  </option>
                ))}
              </Select>
              <FieldError id="kamarId-error" message={err?.kamarId?.[0]} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tanggalMasuk">Tanggal masuk</Label>
              <Input
                {...attr("tanggalMasuk")}
                type="date"
                value={tanggalMasuk}
                onChange={(e) => setTanggalMasuk(e.target.value)}
                aria-describedby={err?.tanggalMasuk ? "tanggalMasuk-error" : "tanggalMasuk-info"}
                required
              />
              {err?.tanggalMasuk ? (
                <FieldError id="tanggalMasuk-error" message={err.tanggalMasuk[0]} />
              ) : (
                <p id="tanggalMasuk-info" className="text-sm text-redup">
                  {hariTempo ? `Jatuh tempo bayar tiap tanggal ${hariTempo}.` : "Menentukan tanggal jatuh tempo."}
                </p>
              )}
            </div>
          </div>
          <p className="text-sm text-redup">Status kamar otomatis menjadi Terisi.</p>
        </fieldset>
      )}

      {props.mode === "ubah" && (
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <Label htmlFor="tanggalMasuk">Tanggal masuk</Label>
          <Input
            {...attr("tanggalMasuk")}
            type="date"
            value={tanggalMasuk}
            onChange={(e) => setTanggalMasuk(e.target.value)}
            aria-describedby={err?.tanggalMasuk ? "tanggalMasuk-error" : "tanggalMasuk-info"}
            required
          />
          {err?.tanggalMasuk ? (
            <FieldError id="tanggalMasuk-error" message={err.tanggalMasuk[0]} />
          ) : (
            <p id="tanggalMasuk-info" className="text-sm text-redup">
              {hariTempo && `Jatuh tempo bayar tiap tanggal ${hariTempo}.`}
            </p>
          )}
        </div>
      )}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-semibold">Kontak dan identitas</legend>

        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <Label htmlFor="noHp">Nomor HP aktif</Label>
          <Input {...attr("noHp")} type="tel" inputMode="tel" autoComplete="off" placeholder="08xxxxxxxxxx" defaultValue={awal?.noHp} required />
          <FieldError id="noHp-error" message={err?.noHp?.[0]} />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-tinta" id="jenisIdentitas-label">
            Jenis identitas
          </span>
          <div role="radiogroup" aria-labelledby="jenisIdentitas-label" className="flex flex-wrap gap-2">
            {JENIS_IDENTITAS.map((j) => (
              <label
                key={j}
                className={cn(
                  "flex h-11 cursor-pointer items-center gap-2 rounded-[10px] border px-4 text-sm font-semibold",
                  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
                  jenis === j ? "border-brand bg-brand-soft" : "border-garis-input bg-permukaan hover:bg-latar",
                )}
              >
                <input
                  type="radio"
                  name="jenisIdentitas"
                  value={j}
                  checked={jenis === j}
                  onChange={() => setJenis(j)}
                  disabled={pending}
                  className="accent-brand"
                />
                {JENIS_IDENTITAS_LABEL[j]}
              </label>
            ))}
          </div>
          <FieldError id="jenisIdentitas-error" message={err?.jenisIdentitas?.[0]} />
        </div>

        <div className="flex flex-col gap-1.5">
          <span id="fotoIdentitas-judul" className="text-sm font-semibold text-tinta">
            {props.mode === "ubah" ? "Ganti foto identitas" : "Foto identitas"}
            {props.mode === "ubah" && <span className="font-normal text-redup"> (opsional)</span>}
          </span>
          <label
            htmlFor="fotoIdentitas"
            className="flex cursor-pointer flex-col gap-1 rounded-[10px] border border-dashed border-garis-input bg-latar px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
          >
            <span className="font-semibold break-all">{namaFile ?? "Pilih file KTP atau KTM"}</span>
            <span id="fotoIdentitas-info" className="text-sm text-redup">
              {namaFile
                ? "Ketuk untuk ganti file."
                : `JPG, PNG, WebP, atau PDF, maksimal 5 MB. Hanya pemilik yang bisa melihat file ini.${
                    props.mode === "ubah" ? " Kosongkan jika tidak diganti." : ""
                  }`}
            </span>
            <input
              id="fotoIdentitas"
              name="fotoIdentitas"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                setErrorFile(undefined);
                setNamaFile(e.currentTarget.files?.[0]?.name);
              }}
              aria-labelledby="fotoIdentitas-judul"
              aria-invalid={errFile ? true : undefined}
              aria-describedby={errFile ? "fotoIdentitas-error" : "fotoIdentitas-info"}
              disabled={pending}
              className="sr-only"
            />
          </label>
          {errFile && <FieldError id="fotoIdentitas-error" message={errFile} />}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-semibold">Kontak darurat</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="kontakDaruratNama">Nama</Label>
            <Input {...attr("kontakDaruratNama")} autoComplete="off" defaultValue={awal?.kontakDaruratNama} required />
            <FieldError id="kontakDaruratNama-error" message={err?.kontakDaruratNama?.[0]} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="kontakDaruratHp">Nomor HP</Label>
            <Input
              {...attr("kontakDaruratHp")}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="08xxxxxxxxxx"
              defaultValue={awal?.kontakDaruratHp}
              required
            />
            <FieldError id="kontakDaruratHp-error" message={err?.kontakDaruratHp?.[0]} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <Label htmlFor="kontakDaruratHubungan">
            Hubungan <span className="font-normal text-redup">(opsional)</span>
          </Label>
          <Input
            {...attr("kontakDaruratHubungan")}
            autoComplete="off"
            placeholder="mis. Orang tua"
            defaultValue={awal?.kontakDaruratHubungan ?? ""}
          />
          <FieldError id="kontakDaruratHubungan-error" message={err?.kontakDaruratHubungan?.[0]} />
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : props.mode === "ubah" ? "Simpan perubahan" : "Simpan penghuni"}
        </Button>
        <Link href={props.batalHref} className={buttonStyles({ variant: "secondary" })}>
          Batal
        </Link>
      </div>
    </form>
  );
}
