"use client";

import { useActionState, useState } from "react";

import { GaleriFoto, TombolUnduh } from "@/components/shared/LihatFoto";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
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
  /** Hari bukti dikirim setelah jatuh tempo; 0 jika tepat waktu. */
  terlambatHari: number;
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

function Pratinjau({
  item,
  ukuran,
  muat = "cover",
  ringkas = false,
}: {
  item: ItemAntreanTampil;
  ukuran: string;
  muat?: "cover" | "contain";
  /** Kotak kecil: teks pengganti dipendekkan. */
  ringkas?: boolean;
}) {
  const kotak = `flex ${ukuran} items-center justify-center overflow-hidden rounded-[10px] border border-garis bg-foto`;
  if (!item.bukti) {
    return (
      <div className={`${kotak} p-2 text-center text-redup ${ringkas ? "text-xs" : "text-sm"}`}>
        {ringkas ? "Tanpa file" : "File bukti tidak ditemukan"}
      </div>
    );
  }

  if (item.bukti.pdf) {
    return (
      <TombolUnduh
        url={item.bukti.url}
        label={ringkas ? "PDF" : "Unduh bukti (PDF)"}
        className={`${kotak} p-2 text-center text-sm font-semibold text-brand`}
      />
    );
  }
  return (
    <GaleriFoto
      judul={`Bukti bayar ${judulItem(item)}`}
      foto={[
        {
          url: item.bukti.url,
          alt: `Bukti bayar ${item.nama}, ${item.periode}`,
        },
      ]}
      className={ukuran}
      classNameFoto={ukuran}
      muat={muat}
    />
  );
}

function ChipTerlambat({ hari }: { hari: number }) {
  if (hari <= 0) return null;
  return <Chip nada="warn" className="self-start">{`Dikirim ${hari} hari lewat jatuh tempo`}</Chip>;
}

type Buka = (jenis: "terima" | "tolak", item: ItemAntreanTampil) => void;

/**
 * Bukti yang paling lama menunggu, ditampilkan besar: tugas pemilik di sini adalah mencocokkan
 * nominal dan nama pengirim di struk dengan tagihan, jadi struknya harus terbaca tanpa dibuka.
 */
function BuktiUtama({ item, buka }: { item: ItemAntreanTampil; buka: Buka }) {
  return (
    <article
      aria-labelledby={`bukti-${item.id}`}
      className="grid gap-5 rounded-[14px] border border-garis bg-permukaan p-4 sm:p-5 grid-cols-[minmax(0,1fr)] md:grid-cols-[18rem_minmax(0,1fr)]"
    >
      <Pratinjau item={item} ukuran="h-72 w-full" muat="contain" />
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <p className="text-sm text-redup">Sewa {item.periode}</p>
          <p id={`bukti-${item.id}`} className="font-display text-[30px] leading-9 tabular-nums">
            {item.nominal}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {item.kamarNomor && <PelatKamar nomor={item.kamarNomor} />}
            <span className="font-semibold break-words">{item.nama}</span>
          </div>
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
          <dt className="text-redup">Dikirim</dt>
          <dd>{item.dikirim}</dd>
          <dt className="text-redup">Jatuh tempo</dt>
          <dd>{item.jatuhTempo}</dd>
        </dl>
        <ChipTerlambat hari={item.terlambatHari} />

        <p className="text-sm text-redup">
          Cocokkan nominal dan nama pengirim di bukti dengan data ini. Ketuk bukti untuk memperbesar.
        </p>
        <div className="mt-auto flex flex-wrap gap-3">
          <Button onClick={() => buka("terima", item)}>Terima pembayaran</Button>
          <Button variant="secondary" onClick={() => buka("tolak", item)}>
            Tolak bukti
          </Button>
        </div>
      </div>
    </article>
  );
}

/** Bukti berikutnya dalam antrean: ringkas, satu baris di layar lebar. */
function BuktiBerikutnya({ item, buka }: { item: ItemAntreanTampil; buka: Buka }) {
  return (
    <li className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto]">
      <Pratinjau item={item} ukuran="h-16 w-16" ringkas />
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {item.kamarNomor && <PelatKamar nomor={item.kamarNomor} />}
          <span className="font-semibold break-words">{item.nama}</span>
          <span className="font-semibold tabular-nums">{item.nominal}</span>
        </div>
        <p className="text-sm text-redup">
          {item.periode} · dikirim {item.dikirim} · jatuh tempo {item.jatuhTempo}
        </p>
        <ChipTerlambat hari={item.terlambatHari} />
      </div>
      <div className="col-span-2 flex gap-2 sm:col-span-1">
        <Button variant="secondary" onClick={() => buka("terima", item)}>
          Terima
        </Button>
        <Button variant="secondary" onClick={() => buka("tolak", item)}>
          Tolak
        </Button>
      </div>
    </li>
  );
}

/**
 * Antrean bukti bayar untuk Pemilik (paling lama menunggu di atas).
 * Dialog disimpan di tingkat panel, jadi pesan berhasil tetap terlihat walau barisnya sudah hilang dari daftar.
 */
export function PanelAntrean({ items }: { items: ItemAntreanTampil[] }) {
  const [dibuka, setDibuka] = useState<Dibuka>(null);
  const tutup = () => setDibuka(null);
  const buka: Buka = (jenis, item) => setDibuka({ jenis, item });
  const [utama, ...sisa] = items;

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

      {!utama ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
          Tidak ada bukti bayar yang menunggu. Bukti baru dari penghuni muncul di sini.
        </p>
      ) : (
        <>
          <BuktiUtama item={utama} buka={buka} />
          {sisa.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="mt-2 text-sm font-semibold">Berikutnya ({sisa.length})</h3>
              <ul className="divide-y divide-garis rounded-[14px] border border-garis bg-permukaan">
                {sisa.map((item) => (
                  <BuktiBerikutnya key={item.id} item={item} buka={buka} />
                ))}
              </ul>
            </div>
          )}
        </>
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
