"use client";

import type { TipeKamar } from "@prisma/client";
import Link from "next/link";
import { useActionState, useState } from "react";

import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { PilihanTombol } from "@/components/ui/PilihanTombol";
import { Textarea } from "@/components/ui/Textarea";
import { formatRupiah } from "@/lib/format";
import type { ActionResult } from "@/types/action-result";

import {
  bersihkanHarga,
  cmKeMeter,
  DESKRIPSI_MAKS,
  FASILITAS_MAKS,
  formatLuas,
  TIPE_KAMAR,
  TIPE_KAMAR_LABEL,
  uraiMeter,
} from "../schemas/kamar-schema";

type Nilai = {
  nomor: string;
  tipe: TipeKamar | "";
  harga: string;
  panjang: string;
  lebar: string;
  fasilitas: string;
  deskripsi: string;
};

type Props = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  /** Diisi saat mengubah kamar; kosong saat membuat kamar baru. */
  kamar?: {
    id: string;
    nomor: string;
    tipe: TipeKamar;
    harga: number;
    panjangCm: number | null;
    lebarCm: number | null;
    fasilitas: string[];
    deskripsi: string | null;
  };
  batalHref: string;
};

function nilaiAwal(kamar: Props["kamar"]): Nilai {
  if (!kamar) return { nomor: "", tipe: "", harga: "", panjang: "", lebar: "", fasilitas: "", deskripsi: "" };
  return {
    nomor: kamar.nomor,
    tipe: kamar.tipe,
    harga: String(kamar.harga),
    panjang: kamar.panjangCm ? cmKeMeter(kamar.panjangCm) : "",
    lebar: kamar.lebarCm ? cmKeMeter(kamar.lebarCm) : "",
    fasilitas: kamar.fasilitas.join("\n"),
    deskripsi: kamar.deskripsi ?? "",
  };
}

/** Satu kelompok isian dengan judul kecil, dipisah garis dari kelompok sebelumnya. */
function Kelompok({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-garis pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="font-sans text-base font-semibold">{judul}</h3>
      {children}
    </section>
  );
}

export function FormKamar({ action, kamar, batalHref }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  // Input dikontrol agar isian tidak hilang saat server mengembalikan error.
  const [nilai, setNilai] = useState<Nilai>(() => nilaiAwal(kamar));
  const ubah = (field: keyof Nilai) => (value: string) => setNilai((v) => ({ ...v, [field]: value }));

  const err = state && !state.ok ? state.fieldErrors : undefined;
  const hargaAngka = Number(bersihkanHarga(nilai.harga));
  const panjangCm = uraiMeter(nilai.panjang);
  const lebarCm = uraiMeter(nilai.lebar);
  const luas = panjangCm && lebarCm ? formatLuas(panjangCm, lebarCm) : null; // NaN dan null jatuh ke null
  const modeUbah = Boolean(kamar);
  // Pratinjau memakai aturan yang sama dengan server: satu per baris, tanpa kosong dan duplikat.
  const daftarFasilitas = [...new Set(nilai.fasilitas.split(/\r?\n/).map((x) => x.trim()).filter(Boolean))];

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-[10px] bg-brand-soft px-3 py-2.5 text-sm text-brand">
          {state.message}
        </p>
      )}

      {kamar && <input type="hidden" name="kamarId" value={kamar.id} />}

      <Kelompok judul="Identitas kamar">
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
              aria-describedby={err?.nomor ? "nomor-error" : "nomor-info"}
              disabled={pending}
              required
            />
            {err?.nomor ? (
              <FieldError id="nomor-error" message={err.nomor[0]} />
            ) : (
              <p id="nomor-info" className="text-sm text-redup">
                Dipakai sebagai alamat halaman kamar.
              </p>
            )}
          </div>

          <PilihanTombol
            id="tipe"
            judul="Tipe kamar"
            opsi={TIPE_KAMAR.map((t) => ({ nilai: t, label: TIPE_KAMAR_LABEL[t] }))}
            nilai={nilai.tipe}
            onPilih={ubah("tipe")}
            error={err?.tipe?.[0]}
            disabled={pending}
          />
        </div>
      </Kelompok>

      <Kelompok judul="Harga dan ukuran">
        <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="harga">Harga sewa per bulan</Label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-redup">Rp</span>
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
              <p id="harga-info" className="text-sm text-redup">
                {Number.isInteger(hargaAngka) && hargaAngka > 0
                  ? `${formatRupiah(hargaAngka)} per bulan`
                  : "Tulis angka saja, mis. 1500000."}
              </p>
            )}
          </div>

          {(
            [
              ["panjang", "panjangCm", "Panjang (opsional)"],
              ["lebar", "lebarCm", "Lebar (opsional)"],
            ] as const
          ).map(([nama, kunci, label]) => (
            <div key={nama} className="flex flex-col gap-1.5">
              <Label htmlFor={nama}>{label}</Label>
              <div className="relative">
                <Input
                  id={nama}
                  name={nama}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="3,5"
                  className="pr-9"
                  value={nilai[nama]}
                  onChange={(e) => ubah(nama)(e.target.value)}
                  aria-invalid={err?.[kunci] ? true : undefined}
                  aria-describedby={err?.[kunci] ? `${nama}-error` : "ukuran-info"}
                  disabled={pending}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-redup">m</span>
              </div>
              <FieldError id={`${nama}-error`} message={err?.[kunci]?.[0]} />
            </div>
          ))}
        </div>
        <p id="ukuran-info" className="text-sm text-redup" aria-live="polite">
          {luas ? `Luas lantai ${luas}.` : "Ukuran dalam meter, mis. 3 dan 3,5 untuk kamar 3 × 3,5 meter."}
        </p>
      </Kelompok>

      <Kelompok judul="Fasilitas dan deskripsi">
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
            <p id="fasilitas-info" className="text-sm text-redup">
              Satu fasilitas per baris, maksimal {FASILITAS_MAKS}. Terbaca {daftarFasilitas.length} fasilitas.
            </p>
          )}
          {daftarFasilitas.length > 0 && (
            <ul aria-label="Pratinjau fasilitas" className="mt-1 flex flex-wrap gap-1.5">
              {daftarFasilitas.map((f) => (
                <li key={f} className="rounded-[6px] bg-segmen px-2 py-0.5 text-[13px] leading-[19px]">
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="deskripsi">
            Deskripsi <span className="font-normal text-redup">(opsional)</span>
          </Label>
          <Textarea
            id="deskripsi"
            name="deskripsi"
            rows={3}
            placeholder="Letak lantai, aturan khusus, dan hal lain yang perlu diketahui calon penghuni."
            value={nilai.deskripsi}
            onChange={(e) => ubah("deskripsi")(e.target.value)}
            aria-invalid={err?.deskripsi ? true : undefined}
            aria-describedby={err?.deskripsi ? "deskripsi-error" : "deskripsi-info"}
            disabled={pending}
          />
          {err?.deskripsi ? (
            <FieldError id="deskripsi-error" message={err.deskripsi[0]} />
          ) : (
            <p id="deskripsi-info" className="text-sm text-redup tabular-nums">
              {nilai.deskripsi.length} dari {DESKRIPSI_MAKS} karakter
            </p>
          )}
        </div>
      </Kelompok>

      <div className="flex flex-wrap gap-3 border-t border-garis pt-5">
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
