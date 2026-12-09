import "server-only";

import { ambilTransaksiLaporan } from "@/features/keuangan/server/keuangan-queries";
import { hariIniWib, type Periode } from "@/features/pembayaran/periode";
import { ambilTunggakan } from "@/features/pembayaran/server/pembayaran-queries";
import { requirePermission } from "@/server/auth/session";

import { susunLaporan } from "../rekap";

/**
 * Laporan keuangan satu bulan (hanya Pemilik). Data diambil lewat modul asalnya:
 * transaksi dari keuangan, tunggakan dari pembayaran.
 */
export async function ambilLaporanBulanan(periode: Periode) {
  await requirePermission({ laporan: ["read"] });

  const [{ transaksi, jumlah }, tunggakan] = await Promise.all([ambilTransaksiLaporan(periode), ambilTunggakan(periode)]);
  return susunLaporan({ periode, transaksi, jumlahTransaksi: jumlah, tunggakan, hariIni: hariIniWib() });
}
