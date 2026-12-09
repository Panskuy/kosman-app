import { beforeEach, describe, expect, it, vi } from "vitest";

import { buatPengumumanSchema, rapikanIsi } from "@/features/pengumuman/schemas/pengumuman-schema";

/** Modul pengumuman (1.4.5): validasi, Server Action, dan query dengan database palsu. */
const prismaMock = {
  pengumuman: { create: vi.fn(), findMany: vi.fn() },
};
const requirePermission = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { _resetRateLimit } = await import("@/server/rate-limit");
const { buatPengumuman } = await import("@/features/pengumuman/server/pengumuman-actions");
const { ambilPengumuman } = await import("@/features/pengumuman/server/pengumuman-queries");

function form(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  return fd;
}

const isian = { judul: "Pemadaman air Sabtu", isi: "Air mati Sabtu pukul 08.00 sampai 12.00 untuk perbaikan pompa." };

beforeEach(() => {
  vi.clearAllMocks();
  _resetRateLimit();
  requirePermission.mockResolvedValue({ user: { id: "penjaga-1" }, role: "penjaga" });
  prismaMock.pengumuman.create.mockResolvedValue({ id: "p1" });
});

describe("buatPengumumanSchema", () => {
  it("menerima isian sah dan merapikan spasi", () => {
    const hasil = buatPengumumanSchema.parse({ judul: "  Judul ok  ", isi: "  Baris satu\r\n\r\n\r\n\r\nBaris dua  " });
    expect(hasil).toEqual({ judul: "Judul ok", isi: "Baris satu\n\nBaris dua" });
  });

  it("menolak judul dan isi yang terlalu pendek, terlalu panjang, atau kosong", () => {
    expect(buatPengumumanSchema.safeParse({ ...isian, judul: "abc" }).success).toBe(false);
    expect(buatPengumumanSchema.safeParse({ ...isian, judul: "a".repeat(101) }).success).toBe(false);
    expect(buatPengumumanSchema.safeParse({ ...isian, isi: "  pendek  " }).success).toBe(false);
    expect(buatPengumumanSchema.safeParse({ ...isian, isi: "a".repeat(2001) }).success).toBe(false);
    expect(buatPengumumanSchema.safeParse({ judul: null, isi: null }).success).toBe(false);
  });

  it("baris kosong berlebih tidak dihitung ke batas isi", () => {
    expect(rapikanIsi(`${"a".repeat(10)}${"\n".repeat(50)}b`)).toBe(`${"a".repeat(10)}\n\nb`);
  });
});

describe("buatPengumuman", () => {
  it("wajib izin pengumuman create", async () => {
    await buatPengumuman(null, form(isian));
    expect(requirePermission).toHaveBeenCalledWith({ pengumuman: ["create"] });
  });

  it("penulis diambil dari sesi, field tambahan di form diabaikan", async () => {
    const hasil = await buatPengumuman(null, form({ ...isian, penulisId: "akun-lain", createdAt: "2020-01-01" }));
    expect(hasil.ok).toBe(true);
    expect(prismaMock.pengumuman.create).toHaveBeenCalledWith({
      data: { judul: isian.judul, isi: isian.isi, penulisId: "penjaga-1" },
      select: { id: true },
    });
  });

  it("isian tidak sah: tidak menyimpan dan mengembalikan error per field", async () => {
    const hasil = await buatPengumuman(null, form({ judul: "", isi: "" }));
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(Object.keys(hasil.fieldErrors ?? {}).sort()).toEqual(["isi", "judul"]);
    expect(prismaMock.pengumuman.create).not.toHaveBeenCalled();
  });

  it("dibatasi 20 pengumuman per jam per akun", async () => {
    for (let i = 0; i < 20; i++) expect((await buatPengumuman(null, form(isian))).ok).toBe(true);
    const hasil = await buatPengumuman(null, form(isian));
    expect(hasil.ok).toBe(false);
    expect(prismaMock.pengumuman.create).toHaveBeenCalledTimes(20);
  });

  it("galat database tidak membocorkan detail", async () => {
    prismaMock.pengumuman.create.mockRejectedValue(new Error("koneksi DB putus: host=10.0.0.1"));
    const hasil = await buatPengumuman(null, form(isian));
    expect(hasil).toEqual({ ok: false, error: "Gagal menyimpan. Coba lagi." });
  });
});

describe("ambilPengumuman", () => {
  const baris = [{ id: "p1", judul: "J", isi: "I", createdAt: new Date(), penulis: { name: "Penjaga Uji" } }];

  beforeEach(() => prismaMock.pengumuman.findMany.mockResolvedValue(baris));

  it("penghuni boleh membaca, tanpa nama penulis", async () => {
    requirePermission.mockResolvedValue({ user: { id: "u" }, role: "penghuni" });
    const hasil = await ambilPengumuman(2);
    expect(requirePermission).toHaveBeenCalledWith({ pengumuman: ["read"] });
    expect(hasil[0].penulis).toBeNull();
    expect(prismaMock.pengumuman.findMany.mock.calls[0][0].take).toBe(2);
  });

  it("pengelola melihat nama penulis; batas daftar tidak bisa dibesarkan", async () => {
    const hasil = await ambilPengumuman(10_000);
    expect(hasil[0].penulis).toBe("Penjaga Uji");
    expect(prismaMock.pengumuman.findMany.mock.calls[0][0].take).toBe(50);
  });
});
