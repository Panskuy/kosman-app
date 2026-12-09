import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { kamarSchema } from "@/features/kamar/schemas/kamar-schema";
import { slugKamar, slugKamarSah } from "@/features/kamar/slug";

const prismaMock = {
  kamar: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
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

const { buatKamar, ubahKamar } = await import("@/features/kamar/server/kamar-actions");

function form(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  return fd;
}

const isian = { nomor: "A3", tipe: "AC", harga: "1500000", fasilitas: "", deskripsi: "" };

function bentrokUnik(field: string) {
  return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "test",
    meta: { target: [field] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
});

// ---------------------------------------------------------------------------

describe("slugKamar", () => {
  it.each([
    ["A3", "a3"],
    ["12", "12"],
    ["A 3", "a-3"],
    ["a-3", "a-3"],
    ["Lt. 2-05", "lt-2-05"],
    ["  B  12 ", "b-12"],
    ["Kamar.Ébène", "kamar-ebene"],
  ])("%j menjadi %j", (nomor, slug) => {
    expect(slugKamar(nomor)).toBe(slug);
  });

  it("nomor tanpa huruf A-Z atau angka menghasilkan slug kosong", () => {
    expect(slugKamar(". - .")).toBe("");
    expect(slugKamar("كمر")).toBe("");
  });
});

describe("slugKamarSah", () => {
  it.each(["a3", "lt-2-05", "12"])("%j diterima", (s) => expect(slugKamarSah(s)).toBe(true));

  it.each(["", "A3", "a--3", "-a3", "a3-", "a_3", "../etc", "a3?x=1", "a".repeat(81), "cmxf nk"])(
    "%j ditolak",
    (s) => expect(slugKamarSah(s)).toBe(false),
  );
});

describe("kamarSchema nomor", () => {
  it("nomor yang hanya tanda baca ditolak karena tidak bisa jadi alamat halaman", () => {
    const hasil = kamarSchema.safeParse({ ...isian, nomor: ". -" });
    expect(hasil.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------

describe("buatKamar", () => {
  it("menyimpan slug dari nomor lalu membuka halaman admin lewat slug", async () => {
    prismaMock.kamar.create.mockResolvedValue({ id: "k1" });
    await expect(buatKamar(null, form({ ...isian, nomor: "Lt. 2-05" }))).rejects.toThrow(
      "REDIRECT /admin/kamar/lt-2-05?baru=1",
    );
    expect(prismaMock.kamar.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ nomor: "Lt. 2-05", slug: "lt-2-05" }) }),
    );
  });

  it("nomor yang slug-nya sama dengan kamar lain ditolak dengan pesan jelas", async () => {
    prismaMock.kamar.create.mockRejectedValue(bentrokUnik("slug"));
    const hasil = await buatKamar(null, form({ ...isian, nomor: "A 3" }));
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.fieldErrors?.nomor?.[0]).toMatch(/terlalu mirip/);
  });

  it("nomor yang persis sama tetap memakai pesan nomor sudah dipakai", async () => {
    prismaMock.kamar.create.mockRejectedValue(bentrokUnik("nomor"));
    const hasil = await buatKamar(null, form(isian));
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.fieldErrors?.nomor?.[0]).toBe("Nomor kamar sudah dipakai kamar lain");
  });
});

describe("ubahKamar", () => {
  it("nomor tetap: tidak pindah halaman", async () => {
    prismaMock.kamar.findUnique.mockResolvedValue({ slug: "a3" });
    prismaMock.kamar.updateMany.mockResolvedValue({ count: 1 });
    const hasil = await ubahKamar(null, form({ ...isian, kamarId: "k1" }));
    expect(hasil.ok).toBe(true);
    expect(prismaMock.kamar.updateMany).toHaveBeenCalledWith({
      where: { id: "k1" },
      data: expect.objectContaining({ nomor: "A3", slug: "a3" }),
    });
  });

  it("nomor berubah: slug ikut berubah dan halaman pindah ke alamat baru", async () => {
    prismaMock.kamar.findUnique.mockResolvedValue({ slug: "a3" });
    prismaMock.kamar.updateMany.mockResolvedValue({ count: 1 });
    await expect(ubahKamar(null, form({ ...isian, nomor: "B1", kamarId: "k1" }))).rejects.toThrow(
      "REDIRECT /admin/kamar/b1?alamatBaru=1",
    );
  });

  it("kamar tidak ada: tidak menulis apa pun", async () => {
    prismaMock.kamar.findUnique.mockResolvedValue(null);
    const hasil = await ubahKamar(null, form({ ...isian, kamarId: "tidak-ada" }));
    expect(hasil.ok).toBe(false);
    expect(prismaMock.kamar.updateMany).not.toHaveBeenCalled();
  });
});
