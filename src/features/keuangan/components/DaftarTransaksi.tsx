"use client";

import type { JenisTransaksi } from "@prisma/client";
import Link from "next/link";
import { useState } from "react";

import { Button, buttonStyles } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Dialog } from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";

import { JENIS_TRANSAKSI_LABEL, NADA_JENIS } from "../schemas/keuangan-schema";
import { FormHapusTransaksi } from "./FormHapusTransaksi";

/** Satu transaksi, sudah diformat di server. */
export type TransaksiBaris = {
  id: string;
  jenis: JenisTransaksi;
  tanggal: string;
  kategori: string;
  keterangan: string | null;
  nominal: string;
  /** Dicatat otomatis oleh sistem (pembayaran/booking): tidak bisa diubah atau dihapus. */
  otomatis: boolean;
  dicatatOleh: string;
};

// Tanda + / − ikut ditulis: warna bukan satu-satunya pembeda pemasukan dan pengeluaran.
const tanda = (t: TransaksiBaris) => (t.jenis === "PEMASUKAN" ? "+" : "−");
const ringkasan = (t: TransaksiBaris) => `${t.kategori} ${t.nominal}, ${t.tanggal}`;

function Nominal({ t }: { t: TransaksiBaris }) {
  return (
    <span className={cn("font-semibold whitespace-nowrap tabular-nums", t.jenis === "PEMASUKAN" ? "text-ok" : "text-danger")}>
      <span className="sr-only">{JENIS_TRANSAKSI_LABEL[t.jenis]} </span>
      <span aria-hidden>{tanda(t)} </span>
      {t.nominal}
    </span>
  );
}

type PropsAksi = {
  t: TransaksiBaris;
  bolehUbah: boolean;
  bolehHapus: boolean;
  onHapus: () => void;
  /** sm hanya di tabel layar lebar (DESIGN.md §6.1); di HP tetap 44 px. */
  size: "sm" | "md";
};

function Aksi({ t, bolehUbah, bolehHapus, onHapus, size }: PropsAksi) {
  if (t.otomatis) return <span className="text-sm text-redup">Otomatis</span>;
  return (
    <span className="flex flex-wrap gap-2">
      {bolehUbah && (
        <Link href={`/admin/keuangan/${t.id}/ubah`} className={buttonStyles({ variant: "secondary", size })}>
          Ubah<span className="sr-only"> {ringkasan(t)}</span>
        </Link>
      )}
      {bolehHapus && (
        <Button variant="secondary" size={size} onClick={onHapus}>
          Hapus<span className="sr-only"> {ringkasan(t)}</span>
        </Button>
      )}
    </span>
  );
}

function Uraian({ t }: { t: TransaksiBaris }) {
  return (
    <>
      <span className="font-semibold">{t.kategori}</span>
      {t.keterangan && <span className="block text-sm break-words text-redup">{t.keterangan}</span>}
    </>
  );
}

/** Daftar transaksi satu bulan: tabel di layar lebar, kartu di HP. */
export function DaftarTransaksi({
  transaksi,
  bolehUbah,
  bolehHapus,
}: {
  transaksi: TransaksiBaris[];
  bolehUbah: boolean;
  bolehHapus: boolean;
}) {
  const [dihapus, setDihapus] = useState<TransaksiBaris | null>(null);
  const tutup = () => setDihapus(null);

  return (
    <>
      <div className="hidden overflow-hidden rounded-[14px] border border-garis bg-permukaan md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-garis bg-latar text-redup">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Tanggal</th>
              <th scope="col" className="px-4 py-3 font-semibold">Jenis</th>
              <th scope="col" className="px-4 py-3 font-semibold">Kategori</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Nominal</th>
              <th scope="col" className="px-4 py-3 font-semibold">Dicatat</th>
              <th scope="col" className="px-4 py-3 font-semibold">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-garis">
            {transaksi.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 whitespace-nowrap">{t.tanggal}</td>
                <td className="px-4 py-3">
                  <Chip nada={NADA_JENIS[t.jenis]}>{JENIS_TRANSAKSI_LABEL[t.jenis]}</Chip>
                </td>
                <td className="max-w-xs px-4 py-3">
                  <Uraian t={t} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Nominal t={t} />
                </td>
                <td className="px-4 py-3 text-redup">{t.dicatatOleh}</td>
                <td className="px-4 py-3">
                  <Aksi t={t} bolehUbah={bolehUbah} bolehHapus={bolehHapus} onHapus={() => setDihapus(t)} size="sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {transaksi.map((t) => (
          <li key={t.id} className="flex flex-col gap-2 rounded-[14px] border border-garis bg-permukaan p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Uraian t={t} />
              </div>
              <Nominal t={t} />
            </div>
            <p className="text-sm text-redup">
              {t.tanggal} · {JENIS_TRANSAKSI_LABEL[t.jenis]} · dicatat {t.dicatatOleh}
            </p>
            {!t.otomatis && (bolehUbah || bolehHapus) && (
              <Aksi t={t} bolehUbah={bolehUbah} bolehHapus={bolehHapus} onHapus={() => setDihapus(t)} size="md" />
            )}
          </li>
        ))}
      </ul>

      <Dialog open={dihapus !== null} onClose={tutup} title="Hapus transaksi?">
        {dihapus && <FormHapusTransaksi key={dihapus.id} id={dihapus.id} ringkasan={ringkasan(dihapus)} onClose={tutup} />}
      </Dialog>
    </>
  );
}
