import "server-only";

import PDFDocument from "pdfkit";

import { JENIS_TRANSAKSI_LABEL } from "@/features/keuangan/schemas/keuangan-schema";
import { STATUS_TAGIHAN_LABEL } from "@/features/pembayaran/schemas/pembayaran-schema";
import { formatRupiah, formatTanggal, formatWaktu } from "@/lib/format";

import type { Laporan } from "../rekap";

type Doc = PDFKit.PDFDocument;
type Kolom = { judul: string; lebar: number; kanan?: boolean };

const TINGGI_BARIS = 18;
const WARNA_GARIS = "#e8dccb";
const WARNA_TEKS = "#2a1c12";
const WARNA_REDUP = "#6b5646";

/**
 * Font standar PDF (Helvetica) hanya punya huruf Latin dasar. Karakter lain (emoji, aksara lain)
 * diganti "?" agar tidak tergambar sebagai huruf acak. Tanda minus Unicode jadi "-".
 */
export function amanPdf(teks: string): string {
  return teks
    .replace(/−/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/gu, "?");
}

function sisaRuang(doc: Doc) {
  return doc.page.height - doc.page.margins.bottom - doc.y;
}

function judulBagian(doc: Doc, teks: string) {
  if (sisaRuang(doc) < TINGGI_BARIS * 4) doc.addPage();
  doc.moveDown(1.2);
  doc.font("Helvetica-Bold").fontSize(12).fillColor(WARNA_TEKS).text(amanPdf(teks), doc.page.margins.left);
  doc.moveDown(0.4);
}

function catatan(doc: Doc, teks: string) {
  doc.font("Helvetica").fontSize(9).fillColor(WARNA_REDUP).text(amanPdf(teks), doc.page.margins.left);
  doc.fillColor(WARNA_TEKS);
}

/** Tabel sederhana; kepala kolom diulang di halaman baru. Isi sel yang terlalu panjang dipotong dengan "...". */
function tabel(doc: Doc, kolom: Kolom[], baris: string[][], tebal: number[] = []) {
  const x0 = doc.page.margins.left;
  const lebarTotal = kolom.reduce((n, k) => n + k.lebar, 0);

  const tulisBaris = (sel: string[], font: string) => {
    const y = doc.y;
    let x = x0;
    doc.font(font).fontSize(9).fillColor(WARNA_TEKS);
    sel.forEach((isi, i) => {
      const k = kolom[i];
      doc.text(amanPdf(isi), x + 4, y + 5, {
        width: k.lebar - 8,
        height: TINGGI_BARIS - 6,
        ellipsis: true,
        align: k.kanan ? "right" : "left",
      });
      x += k.lebar;
    });
    doc
      .moveTo(x0, y + TINGGI_BARIS)
      .lineTo(x0 + lebarTotal, y + TINGGI_BARIS)
      .lineWidth(0.5)
      .strokeColor(WARNA_GARIS)
      .stroke();
    doc.y = y + TINGGI_BARIS;
  };

  const kepala = () => tulisBaris(kolom.map((k) => k.judul), "Helvetica-Bold");

  if (sisaRuang(doc) < TINGGI_BARIS * 2) doc.addPage();
  kepala();
  baris.forEach((sel, i) => {
    if (sisaRuang(doc) < TINGGI_BARIS) {
      doc.addPage();
      kepala();
    }
    tulisBaris(sel, tebal.includes(i) ? "Helvetica-Bold" : "Helvetica");
  });
  doc.x = x0;
}

/** Nomor halaman di kaki setiap halaman, setelah semua isi selesai. */
function nomorHalaman(doc: Doc, label: string) {
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    const bawah = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // menulis di area margin tanpa memicu halaman baru
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(WARNA_REDUP)
      .text(amanPdf(`Laporan keuangan ${label} · halaman ${i - start + 1} dari ${count}`), doc.page.margins.left, doc.page.height - 28, {
        width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
        align: "center",
        lineBreak: false,
      });
    doc.page.margins.bottom = bawah;
  }
}

/** Laporan bulanan sebagai PDF A4. */
export function buatPdf(lap: Laporan, diunduhPada = new Date()): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    margin: 40,
    bufferPages: true,
    info: { Title: `Laporan Keuangan ${lap.label}`, Author: "Zanjabila Kos", Creator: "KOSMAN" },
  });

  const hasil = new Promise<Buffer>((resolve, reject) => {
    const potongan: Buffer[] = [];
    doc.on("data", (b: Buffer) => potongan.push(b));
    doc.on("end", () => resolve(Buffer.concat(potongan)));
    doc.on("error", reject);
  });

  doc.font("Helvetica-Bold").fontSize(18).fillColor(WARNA_TEKS).text("Laporan Keuangan Zanjabila Kos");
  doc.font("Helvetica").fontSize(11).text(amanPdf(lap.label));
  catatan(doc, `Diunduh ${formatWaktu(diunduhPada)} WIB. Daftar penunggak memakai status tagihan saat diunduh.`);

  judulBagian(doc, "Ringkasan");
  tabel(
    doc,
    [
      { judul: "Uraian", lebar: 335 },
      { judul: "Nominal", lebar: 180, kanan: true },
    ],
    [
      ["Pemasukan sewa", formatRupiah(lap.pemasukan.sewa)],
      ["Pemasukan deposit / DP", formatRupiah(lap.pemasukan.deposit)],
      ["Pemasukan lain", formatRupiah(lap.pemasukan.lain)],
      ["Total pemasukan", formatRupiah(lap.pemasukan.total)],
      ["Total pengeluaran", formatRupiah(lap.pengeluaran.total)],
      ["Selisih (pemasukan - pengeluaran)", formatRupiah(lap.selisih)],
    ],
    [3, 5],
  );

  judulBagian(doc, "Pengeluaran per kategori");
  if (lap.pengeluaran.perKategori.length === 0) catatan(doc, "Tidak ada pengeluaran di bulan ini.");
  else
    tabel(
      doc,
      [
        { judul: "Kategori", lebar: 255 },
        { judul: "Jumlah transaksi", lebar: 100, kanan: true },
        { judul: "Total", lebar: 160, kanan: true },
      ],
      lap.pengeluaran.perKategori.map((k) => [k.kategori, String(k.jumlah), formatRupiah(k.total)]),
    );

  judulBagian(doc, `Penunggak (total ${formatRupiah(lap.tunggakan.total)})`);
  if (lap.tunggakan.daftar.length === 0) catatan(doc, `Tidak ada tagihan belum lunas sampai ${lap.label}.`);
  else
    tabel(
      doc,
      [
        { judul: "Penghuni", lebar: 135 },
        { judul: "Kamar", lebar: 55 },
        { judul: "Bulan", lebar: 85 },
        { judul: "Jatuh tempo", lebar: 70 },
        { judul: "Status", lebar: 95 },
        { judul: "Nominal", lebar: 75, kanan: true },
      ],
      lap.tunggakan.daftar.map((t) => [
        t.nama,
        t.kamar ?? (t.sudahKeluar ? "Keluar" : "-"),
        t.periode,
        formatTanggal(t.jatuhTempo),
        `${STATUS_TAGIHAN_LABEL[t.status]}${t.lewatJatuhTempo ? ", lewat" : ""}`,
        formatRupiah(t.nominal),
      ]),
    );

  judulBagian(doc, "Riwayat transaksi");
  if (lap.transaksi.length === 0) catatan(doc, "Tidak ada transaksi di bulan ini.");
  else {
    if (lap.terpotong) catatan(doc, "Transaksi terlalu banyak; hanya sebagian yang dimuat. Hubungi pengembang aplikasi.");
    tabel(
      doc,
      [
        { judul: "Tanggal", lebar: 70 },
        { judul: "Jenis", lebar: 70 },
        { judul: "Kategori", lebar: 105 },
        { judul: "Keterangan", lebar: 185 },
        { judul: "Nominal", lebar: 85, kanan: true },
      ],
      lap.transaksi.map((t) => [
        formatTanggal(t.tanggal),
        JENIS_TRANSAKSI_LABEL[t.jenis],
        t.kategori,
        t.keterangan ?? "",
        `${t.jenis === "PENGELUARAN" ? "-" : ""}${formatRupiah(t.nominal)}`,
      ]),
    );
  }

  nomorHalaman(doc, lap.label);
  doc.end();
  return hasil;
}
