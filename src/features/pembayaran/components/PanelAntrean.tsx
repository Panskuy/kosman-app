"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FieldError } from "@/components/ui/FieldError";
import { Label } from "@/components/ui/Label";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { Textarea } from "@/components/ui/Textarea";

import { terimaPembayaran, tolakPembayaran } from "../server/pembayaran-actions";

/** Data satu bukti bayar, sudah diformat di server. */
export type ItemAntreanTampil = {
  id: string;
  nama: string;
  kamarNomor: string | null;
  periode: string;
  nominal: string;
  jatuhTempo: string;
  dikirim: string;
  bukti: { url: string; pdf: boolean } | null;
};

type Dibuka = { jenis: "terima" | "tolak"; item: ItemAntreanTampil } | null;

function judulItem(item: ItemAntreanTampil) {
  return `${item.kamarNomor ? `kamar ${item.kamarNomor}` : item.nama}, ${item.periode}`;
}

function PesanError({ pesan }: { pesan?: string }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
      {pesan}
    </p>
  );
}

function PesanSelesai({ pesan, onClose }: { pesan?: string; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <p role="status">{pesan}</p>
      <div className="flex justify-end">
        <Button onClick={onClose}>Selesai</Button>
      </div>
    </div>
  );
}

function FormTerima({ item, onClose }: { item: ItemAntreanTampil; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(terimaPembayaran, null);
  if (state?.ok) return <PesanSelesai pesan={state.message} onClose={onClose} />;

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm">
        Pastikan transfer {item.nominal} dari {item.nama} sudah masuk ke rekening. Setelah diterima, tagihan menjadi
        Lunas dan tercatat sebagai pemasukan Sewa Bulanan. Langkah ini tidak bisa dibatalkan dari aplikasi.
      </p>
      <PesanError pesan={state && !state.ok ? state.error : undefined} />
      <input type="hidden" name="pembayaranId" value={item.id} />
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Terima pembayaran"}
        </Button>
      </div>
    </form>
  );
}

function FormTolak({ item, onClose }: { item: ItemAntreanTampil; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(tolakPembayaran, null);
  if (state?.ok) return <PesanSelesai pesan={state.message} onClose={onClose} />;

  const err = state && !state.ok ? state.fieldErrors?.alasan?.[0] : undefined;
  const idAlasan = `alasan-${item.id}`;
  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm">
        Tagihan {item.nama} kembali ke Belum bayar dan alasan ini ditampilkan kepadanya, agar ia bisa mengirim bukti
        yang benar.
      </p>
      <PesanError pesan={state && !state.ok && !err ? state.error : undefined} />
      <input type="hidden" name="pembayaranId" value={item.id} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={idAlasan}>Alasan penolakan</Label>
        <Textarea
          id={idAlasan}
          name="alasan"
          rows={3}
          maxLength={300}
          required
          placeholder="mis. nominal transfer kurang dari tagihan"
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `${idAlasan}-error` : undefined}
          disabled={pending}
        />
        <FieldError id={`${idAlasan}-error`} message={err} />
      </div>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Menyimpan..." : "Tolak bukti"}
        </Button>
      </div>
    </form>
  );
}

function Pratinjau({ item }: { item: ItemAntreanTampil }) {
  const kotak =
    "flex h-40 w-full items-center justify-center overflow-hidden rounded-[10px] border border-garis bg-foto sm:h-28 sm:w-28";
  if (!item.bukti) return <div className={`${kotak} p-2 text-center text-sm text-redup`}>File bukti tidak ditemukan</div>;

  const tautan = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  if (item.bukti.pdf) {
    return (
      <a href={item.bukti.url} className={`${kotak} ${tautan} p-2 text-center text-sm font-semibold text-brand`}>
        Unduh bukti (PDF)
      </a>
    );
  }
  return (
    <a href={item.bukti.url} target="_blank" rel="noopener noreferrer" className={`${kotak} ${tautan}`}>
      {/* <img> biasa: file privat tidak boleh lewat image optimizer Next (lihat next.config.ts). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.bukti.url} alt={`Bukti bayar ${item.nama}, ${item.periode}`} className="h-full w-full object-cover" />
    </a>
  );
}

/**
 * Antrean bukti bayar untuk Pemilik (paling lama menunggu di atas).
 * Dialog disimpan di tingkat panel, jadi pesan berhasil tetap terlihat walau barisnya sudah hilang dari daftar.
 */
export function PanelAntrean({ items }: { items: ItemAntreanTampil[] }) {
  const [dibuka, setDibuka] = useState<Dibuka>(null);
  const tutup = () => setDibuka(null);

  return (
    <section aria-labelledby="antrean-judul" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="antrean-judul" className="font-display text-[22px] leading-7">
          Menunggu verifikasi
        </h2>
        {items.length > 0 && (
          <p className="text-sm text-redup">{items.length} bukti, yang paling lama menunggu di atas</p>
        )}
      </div>

      {items.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
          Tidak ada bukti bayar yang menunggu. Bukti baru dari penghuni muncul di sini.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item, i) => (
            <li
              key={item.id}
              className="grid gap-4 rounded-[14px] border border-garis bg-permukaan p-4 sm:grid-cols-[7rem_1fr_auto] sm:items-center"
            >
              <Pratinjau item={item} />
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  {item.kamarNomor && <PelatKamar nomor={item.kamarNomor} />}
                  <span className="font-semibold break-words">{item.nama}</span>
                </div>
                <p className="text-sm">
                  {item.periode} · <span className="font-semibold tabular-nums">{item.nominal}</span>
                </p>
                <p className="text-sm text-redup">
                  Dikirim {item.dikirim} · jatuh tempo {item.jatuhTempo}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 sm:flex-col">
                {/* DESIGN.md §6.6: satu tombol utama, untuk bukti yang paling lama menunggu. */}
                <Button variant={i === 0 ? "primary" : "secondary"} onClick={() => setDibuka({ jenis: "terima", item })}>
                  Terima
                </Button>
                <Button variant="secondary" onClick={() => setDibuka({ jenis: "tolak", item })}>
                  Tolak
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={dibuka?.jenis === "terima"}
        onClose={tutup}
        title={dibuka ? `Terima pembayaran ${judulItem(dibuka.item)}?` : ""}
      >
        {dibuka?.jenis === "terima" && <FormTerima key={dibuka.item.id} item={dibuka.item} onClose={tutup} />}
      </Dialog>
      <Dialog
        open={dibuka?.jenis === "tolak"}
        onClose={tutup}
        title={dibuka ? `Tolak bukti ${judulItem(dibuka.item)}?` : ""}
      >
        {dibuka?.jenis === "tolak" && <FormTolak key={dibuka.item.id} item={dibuka.item} onClose={tutup} />}
      </Dialog>
    </section>
  );
}
