import ExcelJS from "exceljs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { kelompokPemasukan, susunLaporan } from "@/features/laporan/rekap";

/** Laporan keuangan bulanan (1.4.7): susunan angka, berkas PDF/Excel, dan route unduh. */
const prismaMock = {
  transaksiKeuangan: { findMany: vi.fn(), count: vi.fn() },
  tagihan: { findMany: vi.fn() },
};
const requirePermission = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/server/log", () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

const { buatExcel } = await import("@/features/laporan/server/ekspor-excel");
const { amanPdf, buatPdf } = await import("@/features/laporan/server/ekspor-pdf");
const { GET } = await import("@/app/(admin)/admin/laporan/unduh/route");
const { _resetRateLimit, BATAS } = await import("@/server/rate-limit");

const tgl = (s: string) => new Date(`${s}T00:00:00.000Z`);

const transaksi = [
  { id: "t1", jenis: "PEMASUKAN", nominal: 1_500_000, tanggal: tgl("2026-12-02"), keterangan: null, kategori: { nama: "Sewa bulanan", kode: "SEWA" } },
  { id: "t2", jenis: "PEMASUKAN", nominal: 500_000, tanggal: tgl("2026-12-03"), keterangan: "DP kamar B2", kategori: { nama: "Deposit / DP", kode: "DEPOSIT" } },
  { id: "t3", jenis: "PEMASUKAN", nominal: 50_000, tanggal: tgl("2026-12-04"), keterangan: "Cuci", kategori: { nama: "Laundry", kode: null } },
  { id: "t4", jenis: "PENGELUARAN", nominal: 200_000, tanggal: tgl("2026-12-05"), keterangan: "Token 😀", kategori: { nama: "Listrik", kode: null } },
  { id: "t5", jenis: "PENGELUARAN", nominal: 350_000, tanggal: tgl("2026-12-06"), keterangan: "Servis AC", kategori: { nama: "Perbaikan", kode: null } },
  { id: "t6", jenis: "PENGELUARAN", nominal: 300_000, tanggal: tgl("2026-12-07"), keterangan: null, kategori: { nama: "Listrik", kode: null } },
] as const;

const tunggakan = [
  {
    id: "g1",
    tahun: 2026,
    bulan: 11,
    nominal: 1_200_000,
    jatuhTempo: tgl("2026-11-10"),
    status: "BELUM_BAYAR",
    penghuni: { tanggalKeluar: null, user: { name: "Penghuni Contoh" }, kamar: { nomor: "A1" } },
  },
  {
    id: "g2",
    tahun: 2026,
    bulan: 12,
    nominal: 1_300_000,
    jatuhTempo: tgl("2026-12-20"),
    status: "MENUNGGU_VERIFIKASI",
    penghuni: { tanggalKeluar: tgl("2026-12-15"), user: { name: "Mantan Penghuni" }, kamar: null },
  },
] as const;

const periode = { tahun: 2026, bulan: 12 };

function laporanContoh(jumlahTransaksi: number = transaksi.length) {
  return susunLaporan({
    periode,
    transaksi: transaksi.map((t) => ({ ...t, kategori: { ...t.kategori } })),
    jumlahTransaksi,
    tunggakan: tunggakan.map((t) => ({ ...t, penghuni: { ...t.penghuni } })),
    hariIni: tgl("2026-12-09"),
  });
}

describe("susunLaporan", () => {
  it("memisahkan pemasukan sewa, deposit, dan lain", () => {
    const lap = laporanContoh();
    expect(lap.pemasukan).toEqual({ sewa: 1_500_000, deposit: 500_000, lain: 50_000, total: 2_050_000 });
    expect(lap.pengeluaran.total).toBe(850_000);
    expect(lap.selisih).toBe(1_200_000);
    expect(lap.label).toBe("Desember 2026");
  });

  it("mengurutkan pengeluaran per kategori dari total terbesar", () => {
    expect(laporanContoh().pengeluaran.perKategori).toEqual([
      { kategori: "Listrik", total: 500_000, jumlah: 2 },
      { kategori: "Perbaikan", total: 350_000, jumlah: 1 },
    ]);
  });

  it("menjumlah tunggakan dan menandai yang lewat jatuh tempo", () => {
    const { tunggakan: t } = laporanContoh();
    expect(t.total).toBe(2_500_000);
    expect(t.daftar.map((d) => [d.nama, d.kamar, d.sudahKeluar, d.periode, d.lewatJatuhTempo])).toEqual([
      ["Penghuni Contoh", "A1", false, "November 2026", true],
      ["Mantan Penghuni", null, true, "Desember 2026", false],
    ]);
  });

  it("menandai laporan terpotong jika transaksi melebihi batas ambil", () => {
    expect(laporanContoh().terpotong).toBe(false);
    expect(laporanContoh(transaksi.length + 1).terpotong).toBe(true);
  });

  it("kode kategori tak dikenal masuk pemasukan lain", () => {
    expect(kelompokPemasukan("SEWA")).toBe("sewa");
    expect(kelompokPemasukan("DEPOSIT")).toBe("deposit");
    expect(kelompokPemasukan(null)).toBe("lain");
    expect(kelompokPemasukan("LAIN")).toBe("lain");
  });

  it("laporan kosong tetap punya angka nol", () => {
    const lap = susunLaporan({ periode, transaksi: [], jumlahTransaksi: 0, tunggakan: [], hariIni: tgl("2026-12-09") });
    expect(lap.pemasukan.total).toBe(0);
    expect(lap.selisih).toBe(0);
    expect(lap.pengeluaran.perKategori).toEqual([]);
    expect(lap.tunggakan).toEqual({ daftar: [], total: 0 });
  });
});

describe("berkas laporan", () => {
  it("Excel berisi empat lembar dengan angka ringkasan yang benar", async () => {
    const isi = await buatExcel(laporanContoh());
    expect(isi.subarray(0, 2).toString()).toBe("PK");

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(isi as unknown as ArrayBuffer);
    expect(wb.worksheets.map((s) => s.name)).toEqual(["Ringkasan", "Pengeluaran per kategori", "Penunggak", "Transaksi"]);

    const angka: number[] = [];
    wb.getWorksheet("Ringkasan")!.eachRow((row) => row.eachCell((c) => typeof c.value === "number" && angka.push(c.value)));
    expect(angka).toEqual(expect.arrayContaining([1_500_000, 500_000, 50_000, 2_050_000, 850_000, 1_200_000]));
    expect(wb.getWorksheet("Transaksi")!.actualRowCount).toBe(transaksi.length + 1);
  });

  it("PDF terbentuk, juga saat data kosong", async () => {
    const isi = await buatPdf(laporanContoh(), tgl("2026-12-09"));
    expect(isi.subarray(0, 5).toString()).toBe("%PDF-");

    const kosong = susunLaporan({ periode, transaksi: [], jumlahTransaksi: 0, tunggakan: [], hariIni: tgl("2026-12-09") });
    expect((await buatPdf(kosong)).subarray(0, 5).toString()).toBe("%PDF-");
  });

  it("teks PDF disaring ke huruf yang bisa digambar font standar", () => {
    expect(amanPdf("Token 😀 listrik")).toBe("Token ? listrik");
    expect(amanPdf("Rp1.000 − Rp500 · “ok” Café")).toBe('Rp1.000 - Rp500 · "ok" Café');
  });
});

describe("GET /admin/laporan/unduh", () => {
  beforeEach(() => {
    _resetRateLimit();
    requirePermission.mockResolvedValue({ user: { id: "pemilik1" }, role: "pemilik" });
    prismaMock.transaksiKeuangan.findMany.mockResolvedValue(transaksi);
    prismaMock.transaksiKeuangan.count.mockResolvedValue(transaksi.length);
    prismaMock.tagihan.findMany.mockResolvedValue(tunggakan);
  });

  const minta = (qs: string) => GET(new Request(`http://localhost/admin/laporan/unduh?${qs}`));

  it("wajib izin baca dan ekspor laporan", async () => {
    await minta("periode=2026-12&format=pdf");
    expect(requirePermission).toHaveBeenCalledWith({ laporan: ["read", "export"] });
  });

  it("ditolak jika izin tidak ada (sebelum data diambil)", async () => {
    requirePermission.mockRejectedValueOnce(new Error("FORBIDDEN"));
    await expect(minta("periode=2026-12&format=pdf")).rejects.toThrow("FORBIDDEN");
    expect(prismaMock.transaksiKeuangan.findMany).not.toHaveBeenCalled();
  });

  it.each(["periode=2026-13&format=pdf", "periode=2026-12&format=csv", "format=pdf", "periode=2026-12"])(
    "parameter tidak valid (%s) dijawab 400",
    async (qs) => {
      const res = await minta(qs);
      expect(res.status).toBe(400);
      expect(prismaMock.transaksiKeuangan.findMany).not.toHaveBeenCalled();
    },
  );

  it("mengirim PDF sebagai lampiran yang tidak disimpan cache", async () => {
    const res = await minta("periode=2026-12&format=pdf");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="laporan-keuangan-2026-12.pdf"');
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");
  });

  it("mengirim Excel dengan tipe berkas xlsx", async () => {
    const res = await minta("periode=2026-12&format=xlsx");
    expect(res.headers.get("Content-Type")).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="laporan-keuangan-2026-12.xlsx"');
  });

  it("dibatasi lajunya per akun", async () => {
    const maks = BATAS.laporan.maks;
    prismaMock.transaksiKeuangan.findMany.mockResolvedValue([]);
    prismaMock.transaksiKeuangan.count.mockResolvedValue(0);
    prismaMock.tagihan.findMany.mockResolvedValue([]);
    for (let i = 0; i < maks; i++) expect((await minta("periode=2026-12&format=xlsx")).status).toBe(200);
    expect((await minta("periode=2026-12&format=xlsx")).status).toBe(429);
  }, 30_000);
});
