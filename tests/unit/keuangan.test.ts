import { beforeEach, describe, expect, it, vi } from "vitest";

import { kategoriSistem, transaksiSchema, uraiNominal } from "@/features/keuangan/schemas/keuangan-schema";

/** Modul keuangan (1.4.6): validasi, Server Action, dan query dengan database palsu. */
const prismaMock = {
  kategoriKeuangan: { findUnique: vi.fn(), findMany: vi.fn() },
  transaksiKeuangan: {
    create: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
    findMany: vi.fn(),
    groupBy: vi.fn(),
    count: vi.fn(),
  },
};
const requirePermission = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

const { catatTransaksi, hapusTransaksi, ubahTransaksi } = await import("@/features/keuangan/server/keuangan-actions");
const { ambilKategoriManual, ambilTransaksiPeriode, rentangPeriode } = await import(
  "@/features/keuangan/server/keuangan-queries"
);

function form(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  return fd;
}

const isian = { kategoriId: "katservis", nominal: "350.000", tanggal: "2026-12-01", keterangan: "Servis AC A3" };

beforeEach(() => {
  vi.clearAllMocks();
  requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
  prismaMock.kategoriKeuangan.findUnique.mockResolvedValue({ jenis: "PENGELUARAN", kode: null, aktif: true });
  prismaMock.transaksiKeuangan.create.mockResolvedValue({ id: "t1" });
  prismaMock.transaksiKeuangan.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.transaksiKeuangan.deleteMany.mockResolvedValue({ count: 1 });
});

// ---------------------------------------------------------------------------
// Validasi
// ---------------------------------------------------------------------------

describe("uraiNominal", () => {
  it("menerima penulisan rupiah yang umum", () => {
    expect(uraiNominal("1500000")).toBe(1500000);
    expect(uraiNominal("1.500.000")).toBe(1500000);
    expect(uraiNominal("Rp 1.500.000")).toBe(1500000);
    expect(uraiNominal(" 1 500 000 ")).toBe(1500000);
  });

  it("menolak desimal, negatif, huruf, dan nilai kosong", () => {
    for (const v of ["1,5", "-1000", "1e6", "abc", "", "   ", "0x10", null, 1000]) expect(uraiNominal(v)).toBeNull();
  });
});

describe("transaksiSchema", () => {
  it("mengubah isian menjadi data siap simpan", () => {
    expect(transaksiSchema.parse({ ...isian, keterangan: "  " })).toEqual({
      kategoriId: "katservis",
      nominal: 350000,
      tanggal: new Date("2026-12-01T00:00:00Z"),
      keterangan: null,
    });
  });

  it("menolak nominal 0, terlalu besar, dan tanggal yang tidak ada", () => {
    expect(transaksiSchema.safeParse({ ...isian, nominal: "0" }).success).toBe(false);
    expect(transaksiSchema.safeParse({ ...isian, nominal: "1000000001" }).success).toBe(false);
    expect(transaksiSchema.safeParse({ ...isian, tanggal: "2026-02-31" }).success).toBe(false);
    expect(transaksiSchema.safeParse({ ...isian, tanggal: "01-12-2026" }).success).toBe(false);
    expect(transaksiSchema.safeParse({ ...isian, keterangan: "a".repeat(201) }).success).toBe(false);
  });

  it("hanya kategori Sewa yang khusus sistem; Deposit dicatat manual", () => {
    expect(kategoriSistem("SEWA")).toBe(true);
    expect(kategoriSistem("DEPOSIT")).toBe(false);
    expect(kategoriSistem("PEMASUKAN_LAIN")).toBe(false);
    expect(kategoriSistem(null)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Server Action
// ---------------------------------------------------------------------------

describe("catatTransaksi", () => {
  it("jenis mengikuti kategori, pencatat dari sesi; lalu kembali ke bulan transaksinya", async () => {
    await expect(catatTransaksi(null, form({ ...isian, jenis: "PEMASUKAN", dicatatOlehId: "lain" }))).rejects.toThrow(
      "REDIRECT /admin/keuangan?periode=2026-12&disimpan=1",
    );
    expect(requirePermission).toHaveBeenCalledWith({ keuangan: ["create"] });
    expect(prismaMock.transaksiKeuangan.create).toHaveBeenCalledWith({
      data: {
        jenis: "PENGELUARAN",
        kategoriId: "katservis",
        nominal: 350000,
        tanggal: new Date("2026-12-01T00:00:00Z"),
        keterangan: "Servis AC A3",
        dicatatOlehId: "pemilik-1",
      },
      select: { id: true },
    });
  });

  it("deposit bisa dicatat manual sebagai pemasukan", async () => {
    prismaMock.kategoriKeuangan.findUnique.mockResolvedValue({ jenis: "PEMASUKAN", kode: "DEPOSIT", aktif: true });
    await expect(catatTransaksi(null, form({ ...isian, kategoriId: "katdeposit", nominal: "500.000" }))).rejects.toThrow("REDIRECT");
    expect(prismaMock.transaksiKeuangan.create.mock.calls[0][0].data).toMatchObject({
      jenis: "PEMASUKAN",
      kategoriId: "katdeposit",
      nominal: 500000,
    });
  });

  it("menolak kategori sistem, nonaktif, atau tidak ada", async () => {
    for (const kategori of [{ jenis: "PEMASUKAN", kode: "SEWA", aktif: true }, { jenis: "PENGELUARAN", kode: null, aktif: false }, null]) {
      prismaMock.kategoriKeuangan.findUnique.mockResolvedValueOnce(kategori);
      const hasil = await catatTransaksi(null, form(isian));
      expect(hasil.ok).toBe(false);
      if (!hasil.ok) expect(hasil.fieldErrors?.kategoriId).toBeDefined();
    }
    expect(prismaMock.transaksiKeuangan.create).not.toHaveBeenCalled();
  });

  it("menolak tanggal setelah hari ini", async () => {
    const hasil = await catatTransaksi(null, form({ ...isian, tanggal: "2099-01-01" }));
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.fieldErrors?.tanggal).toBeDefined();
    expect(prismaMock.transaksiKeuangan.create).not.toHaveBeenCalled();
  });
});

describe("ubah dan hapus", () => {
  it("ubah hanya menyentuh transaksi manual", async () => {
    await expect(ubahTransaksi(null, form({ ...isian, transaksiId: "t1" }))).rejects.toThrow("REDIRECT");
    expect(requirePermission).toHaveBeenCalledWith({ keuangan: ["update"] });
    expect(prismaMock.transaksiKeuangan.updateMany.mock.calls[0][0].where).toEqual({
      id: "t1",
      pembayaranId: null,
      bookingId: null,
    });
  });

  it("transaksi otomatis (count 0) ditolak tanpa redirect", async () => {
    prismaMock.transaksiKeuangan.updateMany.mockResolvedValue({ count: 0 });
    const hasil = await ubahTransaksi(null, form({ ...isian, transaksiId: "totomatis" }));
    expect(hasil.ok).toBe(false);

    prismaMock.transaksiKeuangan.deleteMany.mockResolvedValue({ count: 0 });
    expect((await hapusTransaksi(null, form({ transaksiId: "totomatis" }))).ok).toBe(false);
  });

  it("hapus memakai syarat manual dan izin delete", async () => {
    const hasil = await hapusTransaksi(null, form({ transaksiId: "t1" }));
    expect(hasil.ok).toBe(true);
    expect(requirePermission).toHaveBeenCalledWith({ keuangan: ["delete"] });
    expect(prismaMock.transaksiKeuangan.deleteMany).toHaveBeenCalledWith({
      where: { id: "t1", pembayaranId: null, bookingId: null },
    });
  });

  it("id tidak sah tidak sampai ke database", async () => {
    expect((await hapusTransaksi(null, form({ transaksiId: "../x" }))).ok).toBe(false);
    expect((await ubahTransaksi(null, form({ ...isian, transaksiId: "" }))).ok).toBe(false);
    expect(prismaMock.transaksiKeuangan.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.transaksiKeuangan.updateMany).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Query
// ---------------------------------------------------------------------------

describe("query", () => {
  it("rentang periode: awal bulan sampai awal bulan berikutnya (Desember ke Januari)", () => {
    expect(rentangPeriode({ tahun: 2026, bulan: 12 })).toEqual({
      gte: new Date("2026-12-01T00:00:00Z"),
      lt: new Date("2027-01-01T00:00:00Z"),
    });
  });

  it("kategori manual tanpa kategori sistem", async () => {
    prismaMock.kategoriKeuangan.findMany.mockResolvedValue([
      { id: "a", nama: "Sewa Bulanan", jenis: "PEMASUKAN", kode: "SEWA" },
      { id: "b", nama: "Deposit / DP", jenis: "PEMASUKAN", kode: "DEPOSIT" },
      { id: "c", nama: "Pemasukan Lain", jenis: "PEMASUKAN", kode: "PEMASUKAN_LAIN" },
      { id: "d", nama: "Servis AC", jenis: "PENGELUARAN", kode: null },
    ]);
    expect((await ambilKategoriManual()).map((k) => k.id)).toEqual(["b", "c", "d"]);
  });

  it("total per jenis dan penanda transaksi otomatis", async () => {
    prismaMock.transaksiKeuangan.findMany.mockResolvedValue([
      { id: "t1", jenis: "PEMASUKAN", pembayaranId: "p1", bookingId: null },
      { id: "t2", jenis: "PENGELUARAN", pembayaranId: null, bookingId: null },
    ]);
    prismaMock.transaksiKeuangan.groupBy.mockResolvedValue([
      { jenis: "PEMASUKAN", _sum: { nominal: 900000 } },
      { jenis: "PENGELUARAN", _sum: { nominal: 1200000 } },
    ]);
    prismaMock.transaksiKeuangan.count.mockResolvedValue(2);

    const hasil = await ambilTransaksiPeriode({ tahun: 2026, bulan: 12 });

    expect(requirePermission).toHaveBeenCalledWith({ keuangan: ["read"] });
    expect(hasil.total).toEqual({ pemasukan: 900000, pengeluaran: 1200000, selisih: -300000 });
    expect(hasil.transaksi.map((t) => t.otomatis)).toEqual([true, false]);
    expect(hasil.transaksi[0]).not.toHaveProperty("pembayaranId");
    expect(hasil.terpotong).toBe(false);
  });
});
