"use client";

import type { StatusKamar, StatusKomplain } from "@prisma/client";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { Gambar, type NamaIkon } from "@/components/shared/Ikon";
import { TombolUnduh } from "@/components/shared/LihatFoto";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Chip, type NadaStatus } from "@/components/ui/Chip";
import { Dialog } from "@/components/ui/Dialog";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "@/features/komplain/schemas/komplain-schema";
import { cn } from "@/lib/cn";
import { linkWa, rapikanNomorWa } from "@/lib/whatsapp";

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

const LATAR_BAYAR: Record<NadaStatus, string> = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  netral: "bg-netral-soft text-netral",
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

const LATAR_STATUS: Record<StatusKamar, string> = {
  KOSONG: "bg-ok-soft",
  TERBOOKING: "bg-warn-soft",
  TERISI: "bg-latar",
};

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
        "flex h-full w-full flex-col items-start gap-2 rounded-[20px] bg-permukaan text-left transition-colors duration-150 hover:bg-segmen",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        // tepi 2 px menggantikan tepi 1 px, padding dikurangi 1 px agar isi tidak bergeser
        adaKomplain ? "border-2 border-danger p-[11px]" : "border border-garis p-3",
      )}
    >
      <span className={cn("flex w-full items-center justify-between gap-2 rounded-[14px] p-2", LATAR_STATUS[kamar.status])}>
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

/** Latar kepala detail mengikuti status; statusnya tetap tertulis di label. */
const KEPALA_STATUS: Record<StatusKamar, string> = {
  KOSONG: "bg-ok-soft",
  TERBOOKING: "bg-warn-soft",
  TERISI: "bg-segmen",
};

function Judul({ ikon, children }: { ikon: NamaIkon; children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 font-display text-lg leading-6">
      <Gambar nama={ikon} className="text-brand" />
      {children}
    </h3>
  );
}

function Penghuni({ p }: { p: NonNullable<KamarTampil["penghuni"]> }) {
  const wa = rapikanNomorWa(p.noHp);
  return (
    <>
      <div className="rounded-[20px] border border-garis p-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xl text-white"
          >
            {p.nama.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <Link href={`/admin/penghuni/${p.id}`} className={cn(tautan, "break-words")}>
              {p.nama}
            </Link>
            <p className="text-sm text-redup tabular-nums">{p.noHp}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a href={`tel:${p.noHp}`} className={buttonStyles({ variant: "secondary" })}>
            Telepon
          </a>
          {wa && (
            <a
              href={linkWa(wa, `Halo ${p.nama}, `)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: "secondary" })}
            >
              WhatsApp
            </a>
          )}
        </div>
      </div>

      <div className={cn("rounded-[20px] p-4", LATAR_BAYAR[p.bayar.nada])}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm">Bayar bulan ini</p>
          <Chip nada={p.bayar.nada} className="border border-current">
            {p.bayar.teks}
          </Chip>
        </div>
        {p.tagihan && (
          <>
            <p className="mt-1 font-display text-[28px] leading-9 text-tinta tabular-nums">{p.tagihan.nominal}</p>
            <p className="text-sm text-tinta">Jatuh tempo {p.tagihan.jatuhTempo}</p>
          </>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-2">
        {[
          { label: "Masuk", nilai: p.masuk },
          { label: "Jatuh tempo", nilai: `Tiap tanggal ${p.hariJatuhTempo}` },
        ].map((r) => (
          <div key={r.label} className="rounded-[14px] bg-latar p-3">
            <dt className="text-[13px] leading-[19px] text-redup">{r.label}</dt>
            <dd className="text-sm font-semibold">{r.nilai}</dd>
          </div>
        ))}
      </dl>

      <Identitas p={p} />
    </>
  );
}

function DetailKamar({ kamar }: { kamar: KamarTampil }) {
  const p = kamar.penghuni;
  return (
    // Layar lebar: kamar dan komplain di kiri, penghuni di kanan.
    <div className="grid gap-5 md:grid-cols-2 md:grid-rows-[auto_1fr] md:items-start md:gap-x-6">
      <div className="flex flex-col gap-5">
        <div className={cn("flex items-center justify-between gap-3 rounded-[20px] p-4", KEPALA_STATUS[kamar.status])}>
          <div>
            <p className="text-sm">Kamar {kamar.tipe}</p>
            <p className="font-display text-[28px] leading-9 tabular-nums">{kamar.harga}</p>
            <p className="text-sm">per bulan</p>
          </div>
          <StatusKamarBadge status={kamar.status} className="border border-current" />
        </div>

        {kamar.fasilitas.length > 0 ? (
          <ul aria-label="Fasilitas" className="flex flex-wrap gap-1.5">
            {kamar.fasilitas.map((f) => (
              <li key={f} className="rounded-full border border-garis px-3 py-1 text-[13px] leading-[19px]">
                {f}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-redup">Fasilitas belum dicatat.</p>
        )}
      </div>

      <div className="md:col-start-2 md:row-span-2 md:row-start-1">
        <section aria-label="Penghuni" className="flex flex-col gap-3">
          <Judul ikon="orang">Penghuni</Judul>
          {p ? (
            <Penghuni p={p} />
          ) : (
            <p className="rounded-[20px] border border-dashed border-garis-input p-4 text-center text-sm text-redup">
              {kamar.status === "TERBOOKING" ? "Kamar sudah dipesan, penghuni belum dicatat." : "Belum ada penghuni."}
            </p>
          )}
        </section>
      </div>

      {kamar.komplain.jumlah > 0 && (
        <section aria-label="Komplain aktif" className="flex flex-col gap-2 md:col-start-1">
          <Judul ikon="alat">{teksKomplain(kamar.komplain.jumlah)}</Judul>
          <ul className="flex flex-col gap-2">
            {kamar.komplain.daftar.map((k) => (
              <li key={k.id} className="flex items-start justify-between gap-3 rounded-[14px] bg-danger-soft p-3 text-sm">
                <span className="min-w-0">
                  <Link href={`/admin/komplain/${k.id}`} className={cn(tautan, "break-words")}>
                    {k.judul}
                  </Link>
                  <span className="block text-tinta">Dilaporkan {k.dilaporkan}</span>
                </span>
                <Chip nada={NADA_KOMPLAIN[k.status]} className="border border-current">
                  {STATUS_KOMPLAIN_LABEL[k.status]}
                </Chip>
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

      <Dialog open={dibuka !== null} onClose={tutup} title={dibuka ? `Kamar ${dibuka.nomor}` : ""} lebar="lebar">
        {dibuka && <DetailKamar kamar={dibuka} />}
        {/* Tombol menempel di bawah supaya tidak perlu menggulir sampai habis. */}
        <div className="sticky bottom-0 -mx-4 -mb-4 flex justify-end gap-2 border-t border-garis bg-permukaan px-4 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
          <Button variant="secondary" onClick={tutup}>
            Tutup
          </Button>
          {bolehKelolaKamar && dibuka && (
            <Link href={`/admin/kamar/${dibuka.slug}`} className={buttonStyles()}>
              Buka halaman kamar
            </Link>
          )}
        </div>
      </Dialog>
    </>
  );
}
