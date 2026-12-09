import { beforeEach, describe, expect, it, vi } from "vitest";

// Sesi dan database dipalsukan: yang diuji adalah aturan akses di route /api/files.
const getSession = vi.fn();
const countPenghuni = vi.fn();
const bacaFile = vi.fn();

vi.mock("@/server/auth/session", () => ({ getSession: () => getSession() }));
vi.mock("@/server/db/prisma", () => ({ prisma: { penghuni: { count: (a: unknown) => countPenghuni(a) } } }));
vi.mock("@/server/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/storage")>()),
  bacaFile: (key: string) => bacaFile(key),
}));

const { GET } = await import("@/app/api/files/[...path]/route");

const NAMA = "0123456789abcdef0123456789abcdef";
const minta = (key: string) => GET(new Request(`http://localhost/api/files/${key}`), { params: Promise.resolve({ path: key.split("/") }) });
const sesi = (role: string) => ({ user: { id: "u", role } });

beforeEach(() => {
  bacaFile.mockResolvedValue(Buffer.from("isi"));
  countPenghuni.mockResolvedValue(1);
});

describe("file publik", () => {
  it("bisa dibuka tanpa login, di-cache lama", async () => {
    getSession.mockResolvedValue(null);
    const res = await minta(`publik/kamar/${NAMA}.jpg`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("immutable");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});

describe("foto KTP (privat/identitas)", () => {
  const key = `privat/identitas/${NAMA}.jpg`;

  it("Pemilik bisa membuka, tanpa cache", async () => {
    getSession.mockResolvedValue(sesi("pemilik"));
    const res = await minta(key);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each([
    ["Penjaga", sesi("penjaga")],
    ["Penghuni", sesi("penghuni")],
    ["belum login", null],
    ["role palsu", sesi("constructor")],
  ])("%s tidak bisa membuka (404)", async (_nama, s) => {
    getSession.mockResolvedValue(s);
    const res = await minta(key);
    expect(res.status).toBe(404);
    expect(bacaFile).not.toHaveBeenCalled();
  });

  it("file yang tidak tercatat di data penghuni tidak bisa dibuka, walau Pemilik", async () => {
    getSession.mockResolvedValue(sesi("pemilik"));
    countPenghuni.mockResolvedValue(0);
    expect((await minta(key)).status).toBe(404);
  });

  it("PDF diunduh, tidak dibuka di browser", async () => {
    getSession.mockResolvedValue(sesi("pemilik"));
    const res = await minta(`privat/identitas/${NAMA}.pdf`);
    expect(res.headers.get("content-disposition")).toMatch(/^attachment/);
  });
});

describe("folder privat lain", () => {
  it.each(["bukti-bayar", "constructor", "__proto__", "tostring", "hasownproperty"])(
    "privat/%s selalu ditolak, walau Pemilik",
    async (folder) => {
      getSession.mockResolvedValue(sesi("pemilik"));
      expect((await minta(`privat/${folder}/${NAMA}.jpg`)).status).toBe(404);
    },
  );
});
