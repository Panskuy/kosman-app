"use client";

import Image from "next/image";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";

export type FotoTampil = { url: string; alt: string };

const fokus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * Popup foto. Foto dibuka di halaman yang sama, tidak lewat tautan ke tab baru,
 * jadi alamat file tidak tampil di address bar maupun status bar saat kursor di atas foto.
 * Panah kiri/kanan berpindah foto, Escape menutup (bawaan <dialog>).
 */
function PenampilFoto({
  judul,
  foto,
  indeks,
  pindah,
  tutup,
}: {
  judul: string;
  foto: FotoTampil[];
  indeks: number | null;
  pindah: (i: number) => void;
  tutup: () => void;
}) {
  const aktif = indeks === null ? null : foto[indeks];
  const banyak = foto.length > 1;
  const geser = (arah: 1 | -1) => indeks !== null && pindah((indeks + arah + foto.length) % foto.length);

  return (
    <Dialog open={aktif !== null} onClose={tutup} title={judul} lebar="lebar">
      {aktif && (
        <div
          className="flex flex-col gap-4"
          onKeyDown={(e) => {
            if (!banyak) return;
            if (e.key === "ArrowRight") geser(1);
            if (e.key === "ArrowLeft") geser(-1);
          }}
        >
          <div className="flex items-center justify-center overflow-hidden rounded-[10px] bg-foto">
            {/* <img> biasa: file privat tidak boleh lewat image optimizer Next (lihat next.config.ts). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={aktif.url}
              src={aktif.url}
              alt={aktif.alt}
              draggable={false}
              className="max-h-[70vh] w-auto max-w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-redup" aria-live="polite">
              {banyak ? `Foto ${(indeks ?? 0) + 1} dari ${foto.length}` : aktif.alt}
            </p>
            <div className="flex flex-wrap gap-2">
              {banyak && (
                <>
                  <Button variant="secondary" onClick={() => geser(-1)}>
                    Sebelumnya
                  </Button>
                  <Button variant="secondary" onClick={() => geser(1)}>
                    Berikutnya
                  </Button>
                </>
              )}
              <Button onClick={tutup}>Tutup</Button>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

/**
 * Deretan foto kecil; foto yang diketuk dibuka di popup dan bisa digeser ke foto lain.
 * `mulai`: foto sebelum indeks ini tidak ditampilkan sebagai foto kecil (mis. sudah tampil besar),
 * tetapi tetap ikut di popup.
 * `optimasi`: hanya untuk foto publik (foto kamar), memakai next/image.
 */
export function GaleriFoto({
  judul,
  foto,
  className,
  classNameFoto,
  mulai = 0,
  optimasi = false,
  sizes = "200px",
  muat = "cover",
}: {
  judul: string;
  foto: FotoTampil[];
  className?: string;
  classNameFoto?: string;
  mulai?: number;
  optimasi?: boolean;
  sizes?: string;
  /** "contain" untuk dokumen (struk transfer) yang tidak boleh terpotong. */
  muat?: "cover" | "contain";
}) {
  const [indeks, setIndeks] = useState<number | null>(null);

  return (
    <>
      <ul className={className}>
        {foto.map((f, i) =>
          i < mulai ? null : (
            <li key={f.url}>
              <button
                type="button"
                onClick={() => setIndeks(i)}
                aria-label={`Perbesar ${f.alt}`}
                className={cn(
                  "relative block w-full cursor-zoom-in overflow-hidden rounded-[10px] border border-garis bg-foto",
                  fokus,
                  classNameFoto ?? "aspect-4/3",
                )}
              >
                {optimasi ? (
                  <Image
                    src={f.url}
                    alt=""
                    fill
                    sizes={sizes}
                    className={muat === "contain" ? "object-contain" : "object-cover"}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.url}
                    alt=""
                    draggable={false}
                    className={cn("h-full w-full", muat === "contain" ? "object-contain" : "object-cover")}
                  />
                )}
              </button>
            </li>
          ),
        )}
      </ul>
      <PenampilFoto judul={judul} foto={foto} indeks={indeks} pindah={setIndeks} tutup={() => setIndeks(null)} />
    </>
  );
}

/** Tombol teks yang membuka satu foto di popup, pengganti tautan "Lihat bukti". */
export function TombolLihatFoto({
  judul,
  foto,
  label,
  className,
}: {
  judul: string;
  foto: FotoTampil;
  label: string;
  className?: string;
}) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setBuka(true)} className={cn("cursor-pointer", fokus, className)}>
        {label}
      </button>
      <PenampilFoto
        judul={judul}
        foto={[foto]}
        indeks={buka ? 0 : null}
        pindah={() => undefined}
        tutup={() => setBuka(false)}
      />
    </>
  );
}

/**
 * Tombol unduh file PDF privat. Server mengirim PDF sebagai lampiran (Content-Disposition: attachment),
 * jadi browser langsung mengunduh dan halaman tidak berpindah.
 */
export function TombolUnduh({ url, label, className }: { url: string; label: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.location.assign(url)}
      className={cn("cursor-pointer", fokus, className)}
    >
      {label}
    </button>
  );
}
