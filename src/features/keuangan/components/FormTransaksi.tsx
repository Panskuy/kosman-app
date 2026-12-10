"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";

import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { PilihanTombol } from "@/components/ui/PilihanTombol";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggalPanjang } from "@/lib/format";
import type { ActionResult } from "@/types/action-result";

import { JENIS_TRANSAKSI_LABEL, KETERANGAN_MAKS, uraiNominal } from "../schemas/keuangan-schema";

type Jenis = "PEMASUKAN" | "PENGELUARAN";
type Kategori = { id: string; nama: string; jenis: Jenis };

// Pengeluaran lebih dulu: halaman ini terutama untuk pengeluaran kos (pemasukan sewa tercatat otomatis).
const URUTAN_JENIS = ["PENGELUARAN", "PEMASUKAN"] as const satisfies readonly Jenis[];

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
  const [kategoriId, setKategoriId] = useState(awal?.kategoriId ?? "");
  const [jenis, setJenis] = useState<Jenis>(kategori.find((k) => k.id === awal?.kategoriId)?.jenis ?? "PENGELUARAN");
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni);
  const kategoriJenis = kategori.filter((k) => k.jenis === jenis);
  const dipilih = kategori.find((k) => k.id === kategoriId);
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

      <PilihanTombol
        id="jenisTransaksi"
        judul="Jenis"
        opsi={URUTAN_JENIS.map((j) => ({ nilai: j, label: JENIS_TRANSAKSI_LABEL[j] }))}
        nilai={jenis}
        onPilih={(j) => {
          setJenis(j);
          // Kategori dari jenis lain tidak berlaku lagi.
          if (dipilih && dipilih.jenis !== j) setKategoriId("");
        }}
        disabled={pending}
      />

      {kategoriJenis.length === 0 ? (
        <p className="rounded-[10px] bg-latar px-3 py-2.5 text-sm">
          Belum ada kategori {JENIS_TRANSAKSI_LABEL[jenis].toLowerCase()} yang bisa dipilih. Kategori disiapkan
          bersama pemilik kos.
        </p>
      ) : (
        <PilihanTombol
          id="kategoriId"
          judul="Kategori"
          opsi={kategoriJenis.map((k) => ({ nilai: k.id, label: k.nama }))}
          nilai={kategoriId}
          onPilih={setKategoriId}
          keterangan={jenis === "PEMASUKAN" ? "kategoriId-info" : undefined}
          error={err?.kategoriId?.[0]}
          disabled={pending}
        />
      )}
      {jenis === "PEMASUKAN" && (
        <p id="kategoriId-info" className="-mt-3 text-sm text-redup">
          Sewa bulanan tercatat otomatis saat bukti bayar diterima, jadi tidak perlu dicatat di sini.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nominal">Nominal</Label>
          <div className="relative">
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-redup">
              Rp
            </span>
            <Input
              {...attr("nominal", "nominal-info")}
              inputMode="numeric"
              autoComplete="off"
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              className="pl-10 tabular-nums"
              required
            />
          </div>
          <p id="nominal-info" className="text-sm text-redup" aria-live="polite">
            {angka ? `Terbaca ${formatRupiah(angka)}` : "Angka saja, boleh pakai titik."}
          </p>
          <FieldError id="nominal-error" message={err?.nominal?.[0]} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tanggal">Tanggal</Label>
          <Input
            {...attr("tanggal")}
            type="date"
            max={hariIni}
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
          />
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

      {/* Ringkasan: cek tanda (masuk/keluar), jumlah, dan bulan laporan sebelum menyimpan. */}
      <div
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-[10px] px-4 py-3",
          dipilih && angka ? (dipilih.jenis === "PEMASUKAN" ? "bg-ok-soft" : "bg-danger-soft") : "bg-latar",
        )}
      >
        {dipilih && angka ? (
          <>
            <span className="text-sm">
              {JENIS_TRANSAKSI_LABEL[dipilih.jenis]} <strong>{dipilih.nama}</strong>
              {tanggal && `, ${formatTanggalPanjang(new Date(`${tanggal}T00:00:00Z`))}`}
            </span>
            <span
              className={cn(
                "font-display text-[22px] leading-7 tabular-nums",
                dipilih.jenis === "PEMASUKAN" ? "text-ok" : "text-danger",
              )}
            >
              {dipilih.jenis === "PEMASUKAN" ? "+" : "\u2212"}
              {formatRupiah(angka)}
            </span>
          </>
        ) : (
          <span className="text-sm text-redup">Pilih kategori dan isi nominal untuk melihat ringkasannya.</span>
        )}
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
