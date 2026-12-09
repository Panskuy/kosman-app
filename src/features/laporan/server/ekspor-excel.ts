import "server-only";

import ExcelJS from "exceljs";

import { JENIS_TRANSAKSI_LABEL } from "@/features/keuangan/schemas/keuangan-schema";
import { STATUS_TAGIHAN_LABEL } from "@/features/pembayaran/schemas/pembayaran-schema";

import type { Laporan } from "../rekap";

const RUPIAH = '"Rp"#,##0;-"Rp"#,##0';
const TANGGAL = "dd/mm/yyyy";

/** Baris judul kolom: tebal dan berlatar, agar terbaca saat dicetak. */
function tebalkanJudul(ws: ExcelJS.Worksheet) {
  const baris = ws.getRow(1);
  baris.font = { bold: true };
  baris.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3EADF" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

/**
 * Laporan bulanan sebagai .xlsx: satu lembar per bagian. Nilai uang disimpan sebagai angka (bisa dijumlah),
 * teks dari pengguna disimpan sebagai teks biasa (bukan rumus).
 */
export async function buatExcel(lap: Laporan): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "KOSMAN Zanjabila Kos";
  wb.created = new Date();

  // 1. Ringkasan
  const ringkas = wb.addWorksheet("Ringkasan");
  ringkas.columns = [
    { header: `Laporan keuangan ${lap.label}`, key: "uraian", width: 36 },
    { header: "Nominal", key: "nominal", width: 18, style: { numFmt: RUPIAH } },
  ];
  ringkas.addRows([
    { uraian: "Pemasukan sewa", nominal: lap.pemasukan.sewa },
    { uraian: "Pemasukan deposit / DP", nominal: lap.pemasukan.deposit },
    { uraian: "Pemasukan lain", nominal: lap.pemasukan.lain },
    { uraian: "Total pemasukan", nominal: lap.pemasukan.total },
    { uraian: "Total pengeluaran", nominal: lap.pengeluaran.total },
    { uraian: "Selisih (pemasukan - pengeluaran)", nominal: lap.selisih },
    { uraian: "Total tunggakan (status saat diunduh)", nominal: lap.tunggakan.total },
  ]);
  for (const n of [5, 7]) ringkas.getRow(n).font = { bold: true };
  tebalkanJudul(ringkas);

  // 2. Pengeluaran per kategori
  const keluar = wb.addWorksheet("Pengeluaran per kategori");
  keluar.columns = [
    { header: "Kategori", key: "kategori", width: 30 },
    { header: "Jumlah transaksi", key: "jumlah", width: 18 },
    { header: "Total", key: "total", width: 18, style: { numFmt: RUPIAH } },
  ];
  keluar.addRows(lap.pengeluaran.perKategori);
  tebalkanJudul(keluar);

  // 3. Penunggak
  const tunggak = wb.addWorksheet("Penunggak");
  tunggak.columns = [
    { header: "Penghuni", key: "nama", width: 28 },
    { header: "Kamar", key: "kamar", width: 10 },
    { header: "Bulan tagihan", key: "periode", width: 18 },
    { header: "Jatuh tempo", key: "jatuhTempo", width: 14, style: { numFmt: TANGGAL } },
    { header: "Status", key: "status", width: 22 },
    { header: "Nominal", key: "nominal", width: 16, style: { numFmt: RUPIAH } },
  ];
  tunggak.addRows(
    lap.tunggakan.daftar.map((t) => ({
      nama: t.nama,
      kamar: t.kamar ?? (t.sudahKeluar ? "Sudah keluar" : "-"),
      periode: t.periode,
      jatuhTempo: t.jatuhTempo,
      status: `${STATUS_TAGIHAN_LABEL[t.status]}${t.lewatJatuhTempo ? ", lewat jatuh tempo" : ""}`,
      nominal: t.nominal,
    })),
  );
  tebalkanJudul(tunggak);

  // 4. Riwayat transaksi
  const riwayat = wb.addWorksheet("Transaksi");
  riwayat.columns = [
    { header: "Tanggal", key: "tanggal", width: 14, style: { numFmt: TANGGAL } },
    { header: "Jenis", key: "jenis", width: 14 },
    { header: "Kategori", key: "kategori", width: 24 },
    { header: "Keterangan", key: "keterangan", width: 40 },
    { header: "Nominal", key: "nominal", width: 16, style: { numFmt: RUPIAH } },
  ];
  riwayat.addRows(
    lap.transaksi.map((t) => ({
      tanggal: t.tanggal,
      jenis: JENIS_TRANSAKSI_LABEL[t.jenis],
      kategori: t.kategori,
      keterangan: t.keterangan ?? "",
      nominal: t.nominal,
    })),
  );
  tebalkanJudul(riwayat);

  const hasil = await wb.xlsx.writeBuffer();
  return Buffer.from(hasil as ArrayBuffer);
}
