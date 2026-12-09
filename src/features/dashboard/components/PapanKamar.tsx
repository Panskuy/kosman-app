"use client";

import type { StatusKamar, StatusKomplain } from "@prisma/client";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { TombolUnduh } from "@/components/shared/LihatFoto";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Chip, type NadaStatus } from "@/components/ui/Chip";
import { Dialog } from "@/components/ui/Dialog";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "@/features/komplain/schemas/komplain-schema";
import { cn } from "@/lib/cn";

/** Data satu kamar, sudah diformat di server. `fotoIdentitas` hanya pernah terisi untuk Pemilik. */
export type KamarTampil = {
  id: string;
  nomor: string;
  slug: string;
  tipe: string;
  status: StatusKamar;
  harga: string;
  fasilitas: string[];
  komplain: { jumlah: number; daftar: { id: string; judul: string; status: StatusKomplain; dilaporkan: string }[] };
  penghuni: {
    id: string;
    nama: string;
    noHp: string;
    masuk: string;
    hariJatuhTempo: number;
    jenisIdentitas: string;
    fotoIdentitas: { url: string; pdf: boolean } | null;
    bayar: { teks: string; nada: NadaStatus };
    tagihan: { nominal: string; jatuhTempo: string } | null;
  } | null;
};

const WARNA_TEKS: Record<NadaStatus, string> = {
  ok: "text-ok",
  warn: "text-warn",
  danger: "text-danger",
  netral: "text-redup",
};

const tautan =
  "font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function teksKomplain(jumlah: number) {
  return jumlah === 1 ? "Komplain aktif" : `${jumlah} komplain aktif`;
}

/** Legenda di atas grid (DESIGN.md §6.5). */
export function LegendaKamar() {
  return (
    <ul aria-label="Keterangan" className="flex flex-wrap items-center gap-2">
      {(["KOSONG", "TERBOOKING", "TERISI"] as const).map((s) => (
        <li key={s}>
          <StatusKamarBadge status={s} />
        </li>
      ))}
      <li className="rounded-md border-2 border-danger px-2 py-px text-xs leading-4 font-semibold text-danger">
        Komplain aktif
      </li>
    </ul>
  );
}

/** Ubin kamar (DESIGN.md §6.5). Komplain aktif ditandai tepi merah DAN teks, bukan warna saja. */
function UbinKamar({ kamar, onBuka }: { kamar: KamarTampil; onBuka: () => void }) {
  const p = kamar.penghuni;
  const adaKomplain = kamar.komplain.jumlah > 0;
  return (
    <button
      type="button"
      onClick={onBuka}
      aria-haspopup="dialog"
      className={cn(
        "flex h-full w-full flex-col items-start gap-2 rounded-[14px] bg-permukaan text-left transition-colors duration-150 hover:bg-segmen",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        // tepi 2 px menggantikan tepi 1 px, padding dikurangi 1 px agar isi tidak bergeser
        adaKomplain ? "border-2 border-danger p-[11px]" : "border border-garis p-3",
      )}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <PelatKamar nomor={kamar.nomor} />
        <span className="text-xs text-redup">{kamar.tipe}</span>
      </span>
      <StatusKamarBadge status={kamar.status} />
      {p ? (
        <>
          <span className="text-sm break-words">{p.nama}</span>
          <span className={cn("text-xs leading-4", WARNA_TEKS[p.bayar.nada])}>Bayar: {p.bayar.teks}</span>
        </>
      ) : (
        <>
          <span className="text-sm text-redup">Belum ada penghuni</span>
          <span className="text-xs leading-4 text-redup">Tidak ada tagihan</span>
        </>
      )}
      {adaKomplain && <span className="text-xs leading-4 font-semibold text-danger">{teksKomplain(kamar.komplain.jumlah)}</span>}
    </button>
  );
}

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-1.5 text-sm">
      <dt className="text-redup">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Identitas({ p }: { p: NonNullable<KamarTampil["penghuni"]> }) {
  const foto = p.fotoIdentitas;
  if (!foto) return null;
  const judul = `Foto ${p.jenisIdentitas} ${p.nama}`;
  return (
    <section aria-label={`Identitas ${p.nama}`} className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{p.jenisIdentitas}</h3>
      {foto.pdf ? (
        <TombolUnduh
          url={foto.url}
          label={`Unduh ${p.jenisIdentitas} (PDF)`}
          className={buttonStyles({ variant: "secondary", className: "self-start" })}
        />
      ) : (
        // Gambar statis, bukan galeri: dialog di dalam dialog membuat penutupan foto ikut menutup detail kamar.
        // <img> biasa: file privat tidak boleh lewat image optimizer Next (lihat next.config.ts).
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={foto.url}
          alt={judul}
          draggable={false}
          className="aspect-[85.6/54] w-full max-w-xs rounded-[10px] border border-garis bg-foto object-cover"
        />
      )}
    </section>
  );
}

function DetailKamar({ kamar, bolehKelolaKamar }: { kamar: KamarTampil; bolehKelolaKamar: boolean }) {
  const p = kamar.penghuni;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <PelatKamar nomor={kamar.nomor} ukuran="besar" />
        <div className="flex flex-col gap-1">
          <span className="text-sm text-redup">Kamar {kamar.tipe}</span>
          <StatusKamarBadge status={kamar.status} className="self-start" />
        </div>
      </div>

      <dl className="divide-y divide-garis border-y border-garis">
        <Baris label="Harga">
          <span className="font-semibold tabular-nums">{kamar.harga}</span> / bulan
        </Baris>
        <Baris label="Fasilitas">{kamar.fasilitas.length > 0 ? kamar.fasilitas.join(", ") : "Belum dicatat"}</Baris>
      </dl>

      <section aria-label="Penghuni" className="flex flex-col gap-2">
        <h3 className="font-display text-lg leading-6">Penghuni</h3>
        {p ? (
          <>
            <dl className="divide-y divide-garis border-y border-garis">
              <Baris label="Nama">
                <Link href={`/admin/penghuni/${p.id}`} className={tautan}>
                  {p.nama}
                </Link>
              </Baris>
              <Baris label="Nomor HP">
                <a href={`tel:${p.noHp}`} className={tautan}>
                  {p.noHp}
                </a>
              </Baris>
              <Baris label="Masuk">{p.masuk}</Baris>
              <Baris label="Jatuh tempo">Tanggal {p.hariJatuhTempo} tiap bulan</Baris>
              <Baris label="Bayar bulan ini">
                <span className="flex flex-col items-start gap-1">
                  <Chip nada={p.bayar.nada}>{p.bayar.teks}</Chip>
                  {p.tagihan && (
                    <span className="text-redup">
                      <span className="tabular-nums">{p.tagihan.nominal}</span> · jatuh tempo {p.tagihan.jatuhTempo}
                    </span>
                  )}
                </span>
              </Baris>
            </dl>
            <Identitas p={p} />
          </>
        ) : (
          <p className="text-sm text-redup">
            {kamar.status === "TERBOOKING" ? "Kamar sudah dipesan, penghuni belum dicatat." : "Belum ada penghuni."}
          </p>
        )}
      </section>

      {kamar.komplain.jumlah > 0 && (
        <section aria-label="Komplain aktif" className="flex flex-col gap-2">
          <h3 className="font-display text-lg leading-6 text-danger">{teksKomplain(kamar.komplain.jumlah)}</h3>
          <ul className="divide-y divide-garis border-y border-garis">
            {kamar.komplain.daftar.map((k) => (
              <li key={k.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                <span className="min-w-0">
                  <Link href={`/admin/komplain/${k.id}`} className={cn(tautan, "break-words")}>
                    {k.judul}
                  </Link>
                  <span className="block text-redup">Dilaporkan {k.dilaporkan}</span>
                </span>
                <Chip nada={NADA_KOMPLAIN[k.status]}>{STATUS_KOMPLAIN_LABEL[k.status]}</Chip>
              </li>
            ))}
          </ul>
          {kamar.komplain.jumlah > kamar.komplain.daftar.length && (
            <Link href="/admin/komplain" className={cn(tautan, "self-start text-sm")}>
              Lihat semua komplain
            </Link>
          )}
        </section>
      )}

      {bolehKelolaKamar && (
        <Link href={`/admin/kamar/${kamar.slug}`} className={buttonStyles({ variant: "secondary", className: "self-start" })}>
          Buka halaman kamar
        </Link>
      )}
    </div>
  );
}

/** Grid ubin semua kamar. Klik ubin membuka detail kamar dan penghuninya. */
export function PapanKamar({ kamar, bolehKelolaKamar }: { kamar: KamarTampil[]; bolehKelolaKamar: boolean }) {
  const [dibukaId, setDibukaId] = useState<string | null>(null);
  // dicari ulang dari props: setelah data diperbarui server, dialog ikut menampilkan data terbaru
  const dibuka = kamar.find((k) => k.id === dibukaId) ?? null;
  const tutup = () => setDibukaId(null);

  return (
    <>
      <ul className="grid auto-rows-fr grid-cols-[repeat(auto-fill,minmax(9.625rem,1fr))] gap-3">
        {kamar.map((k) => (
          <li key={k.id}>
            <UbinKamar kamar={k} onBuka={() => setDibukaId(k.id)} />
          </li>
        ))}
      </ul>

      <Dialog open={dibuka !== null} onClose={tutup} title={dibuka ? `Kamar ${dibuka.nomor}` : ""}>
        {dibuka && <DetailKamar kamar={dibuka} bolehKelolaKamar={bolehKelolaKamar} />}
        <div className="flex justify-end">
          <Button variant="secondary" onClick={tutup}>
            Tutup
          </Button>
        </div>
      </Dialog>
    </>
  );
}
