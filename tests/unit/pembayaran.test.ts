import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  geserPeriode,
  hariIniWib,
  jatuhTempoPeriode,
  periodeBerjalan,
  uraiPeriode,
  wajibDitagih,
} from "@/features/pembayaran/periode";
import { terbitkanSchema, tolakSchema, uraiHalaman } from "@/features/pembayaran/schemas/pembayaran-schema";

/**
 * Modul pembayaran: aturan periode (fungsi murni) dan Server Action dengan database palsu.
 * `tx` meniru client Prisma di dalam $transaction.
 */
const tx = {
  tagihan: { updateMany: vi.fn() },
  pembayaran: { create: vi.fn(), updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
  notifikasi: { updateMany: vi.fn() },
  kategoriKeuangan: { findUnique: vi.fn() },
  transaksiKeuangan: { create: vi.fn() },
};
const prismaMock = {
  $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  tagihan: { findFirst: vi.fn(), createMany: vi.fn() },
  penghuni: { findMany: vi.fn() },
};
const requirePermission = vi.fn();
const simpanFile = vi.fn();
const hapusFile = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/storage")>()),
  simpanFile: (o: unknown) => simpanFile(o),
  hapusFile: (k: string) => hapusFile(k),
}));

const { _resetRateLimit } = await import("@/server/rate-limit");
const { terbitkanTagihan, unggahBuktiBayar, terimaPembayaran, tolakPembayaran } = await import(
  "@/features/pembayaran/server/pembayaran-actions"
);

const tgl = (iso: string) => new Date(`${iso}T00:00:00Z`);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

function form(data: Record<string, string | File>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  _resetRateLimit();
  hapusFile.mockResolvedValue(undefined);
  simpanFile.mockResolvedValue("privat/bukti-bayar/0123456789abcdef0123456789abcdef.png");
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Aturan periode
// ---------------------------------------------------------------------------

describe("periode tagihan", () => {
  it("bulan berjalan memakai WIB, bukan UTC", () => {
    // 31 Des 2026 17:30 UTC = 1 Jan 2027 00:30 WIB
    const sekarang = new Date("2026-12-31T17:30:00Z");
    expect(periodeBerjalan(sekarang)).toEqual({ tahun: 2027, bulan: 1 });
    expect(hariIniWib(sekarang)).toEqual(tgl("2027-01-01"));
  });

  it("geser periode melewati pergantian tahun", () => {
    expect(geserPeriode({ tahun: 2026, bulan: 12 }, 1)).toEqual({ tahun: 2027, bulan: 1 });
    expect(geserPeriode({ tahun: 2027, bulan: 1 }, -1)).toEqual({ tahun: 2026, bulan: 12 });
    expect(geserPeriode({ tahun: 2026, bulan: 5 }, -17)).toEqual({ tahun: 2024, bulan: 12 });
  });

  it("jatuh tempo dibatasi tanggal 1–28", () => {
    expect(jatuhTempoPeriode({ tahun: 2027, bulan: 2 }, 31)).toEqual(tgl("2027-02-28"));
    expect(jatuhTempoPeriode({ tahun: 2026, bulan: 12 }, 0)).toEqual(tgl("2026-12-01"));
    expect(jatuhTempoPeriode({ tahun: 2026, bulan: 12 }, 15)).toEqual(tgl("2026-12-15"));
  });

  it("penghuni ditagih mulai periode yang jatuh temponya tidak sebelum tanggal masuk", () => {
    const masuk15Des = { tanggalMasuk: tgl("2026-12-15"), hariJatuhTempo: 15 };
    expect(wajibDitagih(masuk15Des, { tahun: 2026, bulan: 11 })).toBe(false);
    expect(wajibDitagih(masuk15Des, { tahun: 2026, bulan: 12 })).toBe(true);
    expect(wajibDitagih(masuk15Des, { tahun: 2027, bulan: 1 })).toBe(true);

    // masuk 31 Jan -> jatuh tempo tiap 28: Januari belum, Februari sudah
    const masuk31Jan = { tanggalMasuk: tgl("2027-01-31"), hariJatuhTempo: 28 };
    expect(wajibDitagih(masuk31Jan, { tahun: 2027, bulan: 1 })).toBe(false);
    expect(wajibDitagih(masuk31Jan, { tahun: 2027, bulan: 2 })).toBe(true);
  });

  it.each([["2026-12", { tahun: 2026, bulan: 12 }], ["2027-01", { tahun: 2027, bulan: 1 }]])(
    "uraiPeriode(%s) sah",
    (v, hasil) => expect(uraiPeriode(v)).toEqual(hasil),
  );

  it.each(["2026-13", "2026-00", "2026-1", "26-12", "1999-12", "2026-12-01", "", " 2026-12", ["2026-12"], null])(
    "uraiPeriode(%j) ditolak",
    (v) => expect(uraiPeriode(v)).toBeNull(),
  );

  it("nomor halaman yang aneh kembali ke 1", () => {
    expect(uraiHalaman("3")).toBe(3);
    for (const v of [undefined, "", "0", "-1", "1e3", "abc", "99999", ["2"]]) expect(uraiHalaman(v)).toBe(1);
  });
});

describe("validasi input pembayaran", () => {
  it("terbitkan hanya untuk bulan lalu, bulan ini, bulan depan", () => {
    const schema = terbitkanSchema(new Date("2026-12-09T03:00:00Z"));
    for (const ok of ["2026-11", "2026-12", "2027-01"]) expect(schema.safeParse({ periode: ok }).success).toBe(true);
    for (const salah of ["2026-10", "2027-02", "2026-13", "x", undefined]) {
      expect(schema.safeParse({ periode: salah }).success).toBe(false);
    }
  });

  it("alasan penolakan wajib, 5–300 karakter, dipangkas", () => {
    expect(tolakSchema.safeParse({ pembayaranId: "p1", alasan: "   kur  " }).success).toBe(false);
    expect(tolakSchema.safeParse({ pembayaranId: "p1", alasan: "x".repeat(301) }).success).toBe(false);
    expect(tolakSchema.parse({ pembayaranId: "p1", alasan: "  nominal kurang  " }).alasan).toBe("nominal kurang");
  });
});

// ---------------------------------------------------------------------------
// Server Action
// ---------------------------------------------------------------------------

describe("unggahBuktiBayar (Penghuni)", () => {
  const SESI = { user: { id: "user-penghuni-1" }, role: "penghuni" };
  const kirim = (file: File = new File([PNG], "bukti.png")) =>
    unggahBuktiBayar(null, form({ tagihanId: "t1", bukti: file }));

  beforeEach(() => {
    requirePermission.mockResolvedValue(SESI);
    prismaMock.tagihan.findFirst.mockResolvedValue({ id: "t1", status: "BELUM_BAYAR", nominal: 900_000 });
    tx.tagihan.updateMany.mockResolvedValue({ count: 1 });
  });

  it("memeriksa izin bayar sebelum apa pun", async () => {
    requirePermission.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(kirim()).rejects.toThrow("FORBIDDEN");
    expect(requirePermission).toHaveBeenCalledWith({ tagihan: ["pay"] });
    expect(prismaMock.tagihan.findFirst).not.toHaveBeenCalled();
  });

  it("tagihan selalu dibatasi ke penghuni yang login (cegah IDOR)", async () => {
    prismaMock.tagihan.findFirst.mockResolvedValue(null); // tagihan milik orang lain
    const r = await kirim();
    expect(r).toMatchObject({ ok: false, error: "Tagihan tidak ditemukan." });
    expect(prismaMock.tagihan.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "t1", penghuni: { userId: "user-penghuni-1" } } }),
    );
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it.each(["LUNAS", "MENUNGGU_VERIFIKASI"])("tagihan %s tidak menerima bukti baru", async (status) => {
    prismaMock.tagihan.findFirst.mockResolvedValue({ id: "t1", status, nominal: 900_000 });
    expect((await kirim()).ok).toBe(false);
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("bukti terkirim: pengingat H-3 tagihan ini ditutup, hanya milik penghuni yang login", async () => {
    simpanFile.mockResolvedValue("privat/bukti-bayar/x.png");
    expect((await kirim()).ok).toBe(true);
    expect(tx.notifikasi.updateMany).toHaveBeenCalledWith({
      where: {
        userId: "user-penghuni-1",
        tipe: "PENGINGAT_TAGIHAN",
        tautan: "/penghuni/tagihan#tagihan-t1",
        dibacaPada: null,
      },
      data: { dibacaPada: expect.any(Date) },
    });
  });

  it("file yang isinya bukan gambar/PDF ditolak walau namanya .png", async () => {
    const r = await kirim(new File(["<script>alert(1)</script>"], "bukti.png", { type: "image/png" }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { bukti: [expect.stringContaining("Format file")] } });
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("dua kiriman bersamaan: yang kalah ditolak dan filenya dihapus", async () => {
    tx.tagihan.updateMany.mockResolvedValue({ count: 0 });
    const r = await kirim();
    expect(r.ok).toBe(false);
    expect(tx.pembayaran.create).not.toHaveBeenCalled();
    expect(hapusFile).toHaveBeenCalledWith("privat/bukti-bayar/0123456789abcdef0123456789abcdef.png");
  });

  it("berhasil: file privat, status menunggu verifikasi, nominal dari tagihan (bukan input)", async () => {
    const r = await kirim();
    expect(r.ok).toBe(true);
    expect(simpanFile).toHaveBeenCalledWith(expect.objectContaining({ visibilitas: "privat", folder: "bukti-bayar" }));
    expect(tx.tagihan.updateMany).toHaveBeenCalledWith({
      where: { id: "t1", penghuni: { userId: "user-penghuni-1" }, status: "BELUM_BAYAR" },
      data: { status: "MENUNGGU_VERIFIKASI" },
    });
    expect(tx.pembayaran.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { tagihanId: "t1", nominal: 900_000, buktiPath: "privat/bukti-bayar/0123456789abcdef0123456789abcdef.png" },
      }),
    );
    expect(hapusFile).not.toHaveBeenCalled();
  });

  it("upload beruntun dibatasi", async () => {
    for (let i = 0; i < 30; i++) await kirim();
    expect(await kirim()).toMatchObject({ ok: false, error: expect.stringContaining("Terlalu banyak") });
  });
});

describe("terimaPembayaran (Pemilik)", () => {
  const terima = () => terimaPembayaran(null, form({ pembayaranId: "p1" }));

  beforeEach(() => {
    requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
    tx.pembayaran.updateMany.mockResolvedValue({ count: 1 });
    tx.pembayaran.findUniqueOrThrow.mockResolvedValue({
      nominal: 900_000,
      tagihanId: "t1",
      tagihan: { tahun: 2026, bulan: 12, penghuni: { kamar: { nomor: "A3" } } },
    });
    tx.tagihan.updateMany.mockResolvedValue({ count: 1 });
    tx.kategoriKeuangan.findUnique.mockResolvedValue({ id: "kat-sewa" });
  });

  it("hanya untuk izin verifikasi", async () => {
    requirePermission.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(terima()).rejects.toThrow("FORBIDDEN");
    expect(requirePermission).toHaveBeenCalledWith({ tagihan: ["verify"] });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("pembayaran yang sudah diproses tidak bisa diterima lagi (tidak dobel pemasukan)", async () => {
    tx.pembayaran.updateMany.mockResolvedValue({ count: 0 });
    const r = await terima();
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("sudah diproses") });
    expect(tx.transaksiKeuangan.create).not.toHaveBeenCalled();
  });

  it("berhasil: tagihan lunas dan tercatat sebagai pemasukan sewa", async () => {
    const r = await terima();
    expect(r.ok).toBe(true);
    expect(tx.pembayaran.updateMany).toHaveBeenCalledWith({
      where: { id: "p1", status: "MENUNGGU" },
      data: expect.objectContaining({ status: "DITERIMA", diverifikasiOlehId: "pemilik-1" }),
    });
    expect(tx.tagihan.updateMany).toHaveBeenCalledWith({
      where: { id: "t1", status: "MENUNGGU_VERIFIKASI" },
      data: { status: "LUNAS" },
    });
    expect(tx.kategoriKeuangan.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { kode: "SEWA" } }));
    expect(tx.transaksiKeuangan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          jenis: "PEMASUKAN",
          nominal: 900_000,
          kategoriId: "kat-sewa",
          pembayaranId: "p1",
          dicatatOlehId: "pemilik-1",
          keterangan: "Sewa kamar A3, Desember 2026",
        }),
      }),
    );
  });

  it("gagal dan dibatalkan jika kategori Sewa belum ada", async () => {
    tx.kategoriKeuangan.findUnique.mockResolvedValue(null);
    const r = await terima();
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("Sewa Bulanan") });
    expect(tx.transaksiKeuangan.create).not.toHaveBeenCalled();
  });
});

describe("tolakPembayaran (Pemilik)", () => {
  beforeEach(() => {
    requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
    tx.pembayaran.updateMany.mockResolvedValue({ count: 1 });
    tx.pembayaran.findUniqueOrThrow.mockResolvedValue({ tagihanId: "t1" });
    tx.tagihan.updateMany.mockResolvedValue({ count: 1 });
  });

  it("alasan wajib diisi", async () => {
    const r = await tolakPembayaran(null, form({ pembayaranId: "p1", alasan: "" }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { alasan: expect.any(Array) } });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("tagihan kembali ke Belum bayar agar penghuni bisa kirim ulang", async () => {
    const r = await tolakPembayaran(null, form({ pembayaranId: "p1", alasan: "Nominal kurang" }));
    expect(r.ok).toBe(true);
    expect(requirePermission).toHaveBeenCalledWith({ tagihan: ["verify"] });
    expect(tx.pembayaran.updateMany).toHaveBeenCalledWith({
      where: { id: "p1", status: "MENUNGGU" },
      data: expect.objectContaining({ status: "DITOLAK", alasanPenolakan: "Nominal kurang" }),
    });
    expect(tx.tagihan.updateMany).toHaveBeenCalledWith({
      where: { id: "t1", status: "MENUNGGU_VERIFIKASI" },
      data: { status: "BELUM_BAYAR" },
    });
    expect(tx.transaksiKeuangan.create).not.toHaveBeenCalled();
  });
});

describe("terbitkanTagihan (Pemilik)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-09T03:00:00Z"));
    requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
    prismaMock.tagihan.createMany.mockResolvedValue({ count: 1 });
  });

  it("hanya untuk izin terbitkan", async () => {
    requirePermission.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(terbitkanTagihan(null, form({ periode: "2026-12" }))).rejects.toThrow("FORBIDDEN");
    expect(requirePermission).toHaveBeenCalledWith({ tagihan: ["create"] });
  });

  it("periode di luar rentang ditolak", async () => {
    const r = await terbitkanTagihan(null, form({ periode: "2027-06" }));
    expect(r.ok).toBe(false);
    expect(prismaMock.penghuni.findMany).not.toHaveBeenCalled();
  });

  it("hanya penghuni aktif yang sudah masuk; nominal = harga kamar; tagihan lama dilewati", async () => {
    prismaMock.penghuni.findMany.mockResolvedValue([
      { id: "p-lama", tanggalMasuk: tgl("2026-03-10"), hariJatuhTempo: 10, kamar: { harga: 900_000 } },
      { id: "p-baru", tanggalMasuk: tgl("2026-12-20"), hariJatuhTempo: 20, kamar: { harga: 1_200_000 } },
      { id: "p-belum", tanggalMasuk: tgl("2027-01-05"), hariJatuhTempo: 5, kamar: { harga: 800_000 } },
    ]);
    const r = await terbitkanTagihan(null, form({ periode: "2026-12" }));
    expect(r.ok).toBe(true);
    expect(prismaMock.penghuni.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tanggalKeluar: null, kamarId: { not: null } } }),
    );
    expect(prismaMock.tagihan.createMany).toHaveBeenCalledWith({
      data: [
        { penghuniId: "p-lama", tahun: 2026, bulan: 12, nominal: 900_000, jatuhTempo: tgl("2026-12-10") },
        { penghuniId: "p-baru", tahun: 2026, bulan: 12, nominal: 1_200_000, jatuhTempo: tgl("2026-12-20") },
      ],
      skipDuplicates: true,
    });
  });
});
