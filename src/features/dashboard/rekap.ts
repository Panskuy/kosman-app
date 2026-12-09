/**
 * Aturan rekap dashboard kamar (3.10). Fungsi murni (tanpa database), diuji di tests/unit/dashboard.test.ts.
 */
import type { StatusKamar, StatusTagihan } from "@prisma/client";

import type { NadaStatus } from "@/components/ui/Chip";
import { kunciPeriode, wajibDitagih, type Periode } from "@/features/pembayaran/periode";
import { formatTanggal } from "@/lib/format";

// ---------------------------------------------------------------------------
// Status bayar bulan berjalan (ubin kamar)
// ---------------------------------------------------------------------------

export type StatusBayar =
  | { jenis: "lunas" }
  | { jenis: "menunggu" }
  | { jenis: "belum"; lewatJatuhTempo: boolean }
  | { jenis: "belum-diterbitkan" } // seharusnya sudah ditagih, tetapi tagihannya belum dibuat pemilik
  | { jenis: "belum-wajib" }; // baru masuk setelah jatuh tempo bulan ini

export function statusBayarBulanIni(
  penghuni: {
    tanggalMasuk: Date;
    hariJatuhTempo: number;
    tagihan: { status: StatusTagihan; jatuhTempo: Date } | null;
  },
  periode: Periode,
  hariIni: Date,
): StatusBayar {
  const t = penghuni.tagihan;
  if (!t) return wajibDitagih(penghuni, periode) ? { jenis: "belum-diterbitkan" } : { jenis: "belum-wajib" };
  if (t.status === "LUNAS") return { jenis: "lunas" };
  if (t.status === "MENUNGGU_VERIFIKASI") return { jenis: "menunggu" };
  return { jenis: "belum", lewatJatuhTempo: t.jatuhTempo.getTime() < hariIni.getTime() };
}

/** Teks setelah "Bayar: " di ubin, dan nadanya. */
export function labelBayar(s: StatusBayar): { teks: string; nada: NadaStatus } {
  switch (s.jenis) {
    case "lunas":
      return { teks: "Lunas", nada: "ok" };
    case "menunggu":
      return { teks: "Menunggu verifikasi", nada: "warn" };
    case "belum":
      return { teks: s.lewatJatuhTempo ? "Belum bayar, lewat jatuh tempo" : "Belum bayar", nada: "danger" };
    case "belum-diterbitkan":
      return { teks: "Tagihan belum diterbitkan", nada: "warn" };
    case "belum-wajib":
      return { teks: "Mulai ditagih bulan depan", nada: "netral" };
  }
}

// ---------------------------------------------------------------------------
// Ringkasan dan urutan kamar
// ---------------------------------------------------------------------------

export function ringkasStatusKamar(kamar: { status: StatusKamar }[]) {
  const hitung = (s: StatusKamar) => kamar.filter((k) => k.status === s).length;
  return { total: kamar.length, kosong: hitung("KOSONG"), terbooking: hitung("TERBOOKING"), terisi: hitung("TERISI") };
}

const pembanding = new Intl.Collator("id", { numeric: true, sensitivity: "base" });

/** Urutan alami nomor kamar: A2 sebelum A10. */
export function urutkanNomor<T extends { nomor: string }>(kamar: T[]): T[] {
  return [...kamar].sort((a, b) => pembanding.compare(a.nomor, b.nomor));
}

// ---------------------------------------------------------------------------
// Panel "Perlu tindakan" (DESIGN.md §6.6)
// ---------------------------------------------------------------------------

export type JenisTindakan = "bukti" | "komplain" | "tagihan";

export type BarisTindakan = {
  jenis: JenisTindakan;
  jumlah: number;
  judul: string;
  meta: string;
  /** Nomor kamar terkait, unik, sesuai urutan menunggu. */
  kamar: string[];
  /** Kamar terkait yang tidak ditampilkan sebagai pelat. */
  kamarLainnya: number;
  href: string;
  tombol: string;
  /** Waktu item yang paling lama menunggu; dasar urutan baris. */
  sejak: Date;
};

export const MAKS_PELAT = 3;

type ItemBukti = { dikirim: Date; kamar: string | null };
type ItemKomplain = { id: string; judul: string; dilaporkan: Date; kamar: string | null };
type ItemTagihan = { tahun: number; bulan: number; jatuhTempo: Date; kamar: string | null };

/** Semua item urut paling lama di depan. `jumlah` = total sebenarnya (item bisa dibatasi). */
type Masukan = {
  bukti: { jumlah: number; item: ItemBukti[] } | null; // null: pemanggil tidak berhak memverifikasi
  komplain: { jumlah: number; item: ItemKomplain[] };
  tagihan: { jumlah: number; item: ItemTagihan[] };
};

function pelat(nomor: (string | null)[]) {
  const unik = [...new Set(nomor.filter((n): n is string => !!n))];
  return { kamar: unik.slice(0, MAKS_PELAT), kamarLainnya: Math.max(0, unik.length - MAKS_PELAT) };
}

const awalan = (jumlah: number, kata: string) => (jumlah === 1 ? kata : `Paling lama ${kata.toLowerCase()}`);

/**
 * Baris panel, satu per jenis pekerjaan, diurutkan dari yang paling lama menunggu.
 * Jenis tanpa item tidak ditampilkan.
 */
export function susunTindakan({ bukti, komplain, tagihan }: Masukan): BarisTindakan[] {
  const baris: BarisTindakan[] = [];

  const b0 = bukti?.item[0];
  if (bukti && b0 && bukti.jumlah > 0) {
    baris.push({
      jenis: "bukti",
      jumlah: bukti.jumlah,
      judul: "Bukti bayar menunggu verifikasi",
      meta: `${awalan(bukti.jumlah, "Dikirim")} ${formatTanggal(b0.dikirim)}`,
      ...pelat(bukti.item.map((i) => i.kamar)),
      href: "/admin/pembayaran",
      tombol: "Periksa bukti",
      sejak: b0.dikirim,
    });
  }

  const k0 = komplain.item[0];
  if (k0 && komplain.jumlah > 0) {
    const satu = komplain.jumlah === 1;
    baris.push({
      jenis: "komplain",
      jumlah: komplain.jumlah,
      judul: "Komplain belum ditanggapi",
      meta: `${awalan(komplain.jumlah, "Dilaporkan")} ${formatTanggal(k0.dilaporkan)} · ${k0.judul}`,
      ...pelat(komplain.item.map((i) => i.kamar)),
      href: satu ? `/admin/komplain/${k0.id}` : "/admin/komplain",
      tombol: satu ? "Buka komplain" : "Lihat komplain",
      sejak: k0.dilaporkan,
    });
  }

  const t0 = tagihan.item[0];
  if (t0 && tagihan.jumlah > 0) {
    baris.push({
      jenis: "tagihan",
      jumlah: tagihan.jumlah,
      judul: "Tagihan lewat jatuh tempo",
      meta: `${awalan(tagihan.jumlah, "Jatuh tempo")} ${formatTanggal(t0.jatuhTempo)}`,
      ...pelat(tagihan.item.map((i) => i.kamar)),
      // dibuka di bulan tagihan yang paling lama tertunggak
      href: `/admin/pembayaran?periode=${kunciPeriode(t0)}`,
      tombol: "Lihat tagihan",
      sejak: t0.jatuhTempo,
    });
  }

  return baris.sort((a, b) => a.sejak.getTime() - b.sejak.getTime());
}
