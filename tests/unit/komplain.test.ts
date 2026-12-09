import { beforeEach, describe, expect, it, vi } from "vitest";

import { buatKomplainSchema, statusBerikutnya, ubahStatusKomplainSchema } from "@/features/komplain/schemas/komplain-schema";

/**
 * Modul komplain: validasi dan Server Action dengan database palsu.
 * `tx` meniru client Prisma di dalam $transaction.
 */
const tx = {
  komplain: { create: vi.fn(), updateMany: vi.fn() },
  riwayatKomplain: { create: vi.fn() },
};
const prismaMock = {
  $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  penghuni: { findUnique: vi.fn() },
};
const requirePermission = vi.fn();
const simpanFile = vi.fn();
const hapusFile = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/server/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/storage")>()),
  simpanFile: (o: unknown) => simpanFile(o),
  hapusFile: (k: string) => hapusFile(k),
}));

const { _resetRateLimit } = await import("@/server/rate-limit");
const { buatKomplain, ubahStatusKomplain } = await import("@/features/komplain/server/komplain-actions");

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const png = (nama = "a.png") => new File([PNG], nama, { type: "image/png" });

function form(data: Record<string, string | File | File[]>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  return fd;
}

const isian = { jenis: "KAMAR", judul: "AC tidak dingin", deskripsi: "AC kamar tidak dingin sejak kemarin malam." };

beforeEach(() => {
  vi.clearAllMocks();
  _resetRateLimit();
  requirePermission.mockResolvedValue({ user: { id: "penghuni-1" }, role: "penghuni" });
  prismaMock.penghuni.findUnique.mockResolvedValue({ kamarId: "kamar-a3", tanggalKeluar: null });
  tx.komplain.create.mockResolvedValue({ id: "k1" });
  hapusFile.mockResolvedValue(undefined);
  let n = 0;
  simpanFile.mockImplementation(async () => `privat/komplain/${String(++n).padStart(32, "0")}.png`);
});

// ---------------------------------------------------------------------------

describe("validasi komplain", () => {
  it("judul dan deskripsi dipangkas, terlalu pendek ditolak", () => {
    expect(buatKomplainSchema.safeParse({ ...isian, judul: "   AC  " }).success).toBe(false);
    expect(buatKomplainSchema.safeParse({ ...isian, deskripsi: "rusak" }).success).toBe(false);
    expect(buatKomplainSchema.safeParse({ ...isian, jenis: "LAIN" }).success).toBe(false);
  });

  it("status hanya boleh maju", () => {
    expect(statusBerikutnya("DITERIMA")).toEqual(["DIPROSES", "SELESAI"]);
    expect(statusBerikutnya("DIPROSES")).toEqual(["SELESAI"]);
    expect(statusBerikutnya("SELESAI")).toEqual([]);

    const ubah = (statusLama: string, statusBaru: string) =>
      ubahStatusKomplainSchema.safeParse({ komplainId: "k1", statusLama, statusBaru, catatan: "" }).success;
    expect(ubah("DITERIMA", "SELESAI")).toBe(true);
    expect(ubah("SELESAI", "DIPROSES")).toBe(false);
    expect(ubah("DIPROSES", "DIPROSES")).toBe(false);
  });

  it("id komplain yang aneh ditolak", () => {
    for (const komplainId of ["../x", "K1", "a".repeat(41), ""]) {
      const hasil = ubahStatusKomplainSchema.safeParse({ komplainId, statusLama: "DITERIMA", statusBaru: "DIPROSES" });
      expect(hasil.success).toBe(false);
    }
  });
});

// ---------------------------------------------------------------------------

describe("buatKomplain", () => {
  it("memeriksa izin sebelum menyentuh database", async () => {
    requirePermission.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(buatKomplain(null, form(isian))).rejects.toThrow("FORBIDDEN");
    expect(requirePermission).toHaveBeenCalledWith({ komplain: ["create"] });
    expect(prismaMock.penghuni.findUnique).not.toHaveBeenCalled();
  });

  it("kamar diambil dari data hunian pelapor, kamarId dari input diabaikan", async () => {
    await expect(buatKomplain(null, form({ ...isian, kamarId: "kamar-orang-lain" }))).rejects.toThrow(
      "REDIRECT /penghuni/komplain/k1?baru=1",
    );
    expect(prismaMock.penghuni.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "penghuni-1" } }),
    );
    const data = tx.komplain.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ jenis: "KAMAR", kamarId: "kamar-a3", pelaporId: "penghuni-1" });
    expect(data.riwayat).toEqual({ create: { status: "DITERIMA", olehId: "penghuni-1" } });
  });

  it("komplain area bersama tidak terikat kamar", async () => {
    await expect(buatKomplain(null, form({ ...isian, jenis: "UMUM" }))).rejects.toThrow("REDIRECT");
    expect(tx.komplain.create.mock.calls[0][0].data.kamarId).toBeNull();
  });

  it("penghuni yang sudah keluar atau belum tercatat ditolak", async () => {
    prismaMock.penghuni.findUnique.mockResolvedValue({ kamarId: null, tanggalKeluar: new Date() });
    expect((await buatKomplain(null, form(isian))).ok).toBe(false);
    prismaMock.penghuni.findUnique.mockResolvedValue(null);
    expect((await buatKomplain(null, form(isian))).ok).toBe(false);
    expect(tx.komplain.create).not.toHaveBeenCalled();
  });

  it("komplain kamar ditolak jika penghuni tidak menempati kamar", async () => {
    prismaMock.penghuni.findUnique.mockResolvedValue({ kamarId: null, tanggalKeluar: null });
    const hasil = await buatKomplain(null, form(isian));
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.fieldErrors?.jenis).toBeDefined();
  });

  it("foto disimpan privat dan tercatat bersama komplain", async () => {
    await expect(buatKomplain(null, form({ ...isian, foto: [png(), png("b.png")] }))).rejects.toThrow("REDIRECT");
    expect(simpanFile).toHaveBeenCalledTimes(2);
    expect(simpanFile).toHaveBeenCalledWith(expect.objectContaining({ visibilitas: "privat", folder: "komplain" }));
    expect(tx.komplain.create.mock.calls[0][0].data.foto.create).toHaveLength(2);
  });

  it("lebih dari 3 foto ditolak sebelum ada yang disimpan", async () => {
    const hasil = await buatKomplain(null, form({ ...isian, foto: [png(), png(), png(), png()] }));
    expect(hasil.ok).toBe(false);
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("file yang bukan gambar ditolak walau namanya .png, dan foto lain tidak ikut tersimpan", async () => {
    const palsu = new File(["<script>alert(1)</script>"], "c.png", { type: "image/png" });
    const hasil = await buatKomplain(null, form({ ...isian, foto: [png(), palsu] }));
    expect(hasil.ok).toBe(false);
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("input file kosong (tanpa foto) tidak dihitung", async () => {
    const kosong = new File([], "", { type: "application/octet-stream" });
    await expect(buatKomplain(null, form({ ...isian, foto: kosong }))).rejects.toThrow("REDIRECT");
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("jika penyimpanan data gagal, foto yang sudah tersimpan dihapus", async () => {
    tx.komplain.create.mockRejectedValue(new Error("db mati"));
    const hasil = await buatKomplain(null, form({ ...isian, foto: [png(), png()] }));
    expect(hasil.ok).toBe(false);
    expect(hapusFile).toHaveBeenCalledTimes(2);
  });

  it("dibatasi 10 komplain per jam per akun", async () => {
    for (let i = 0; i < 10; i++) await buatKomplain(null, form(isian)).catch(() => undefined);
    const hasil = await buatKomplain(null, form(isian));
    expect(hasil).toMatchObject({ ok: false });
    expect(tx.komplain.create).toHaveBeenCalledTimes(10);
  });
});

// ---------------------------------------------------------------------------

describe("ubahStatusKomplain", () => {
  const ubah = (statusLama: string, statusBaru: string, catatan = "") =>
    ubahStatusKomplain(null, form({ komplainId: "k1", statusLama, statusBaru, catatan }));

  beforeEach(() => {
    requirePermission.mockResolvedValue({ user: { id: "penjaga-1" }, role: "penjaga" });
  });

  it("memeriksa izin sebelum menyentuh database", async () => {
    requirePermission.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(ubah("DITERIMA", "DIPROSES")).rejects.toThrow("FORBIDDEN");
    expect(requirePermission).toHaveBeenCalledWith({ komplain: ["update-status"] });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("status mundur ditolak tanpa menyentuh database", async () => {
    const hasil = await ubah("SELESAI", "DITERIMA");
    expect(hasil.ok).toBe(false);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("berhasil: status lama jadi syarat, riwayat dicatat atas nama petugas", async () => {
    tx.komplain.updateMany.mockResolvedValue({ count: 1 });
    const hasil = await ubah("DITERIMA", "DIPROSES", "  Teknisi datang besok  ");
    expect(hasil.ok).toBe(true);
    expect(tx.komplain.updateMany).toHaveBeenCalledWith({
      where: { id: "k1", status: "DITERIMA" },
      data: { status: "DIPROSES", selesaiPada: null },
    });
    expect(tx.riwayatKomplain.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { komplainId: "k1", status: "DIPROSES", catatan: "Teknisi datang besok", olehId: "penjaga-1" },
      }),
    );
  });

  it("selesai mencatat waktu selesai", async () => {
    tx.komplain.updateMany.mockResolvedValue({ count: 1 });
    await ubah("DIPROSES", "SELESAI");
    expect(tx.komplain.updateMany.mock.calls[0][0].data.selesaiPada).toBeInstanceOf(Date);
  });

  it("status sudah diubah petugas lain: tidak ada riwayat yang tercatat", async () => {
    tx.komplain.updateMany.mockResolvedValue({ count: 0 });
    const hasil = await ubah("DITERIMA", "DIPROSES");
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.error).toMatch(/diubah orang lain/);
    expect(tx.riwayatKomplain.create).not.toHaveBeenCalled();
  });
});
