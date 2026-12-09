import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const $transaction = vi.fn();
vi.mock("@/server/db/prisma", () => ({ prisma: { $transaction: (...a: unknown[]) => $transaction(...a) } }));

const { transaksi } = await import("@/server/db/transaksi");
const { ringkasError } = await import("@/server/log");
const { BATAS, cobaAmbilJatah, _resetRateLimit } = await import("@/server/rate-limit");

const deadlock = () =>
  new Prisma.PrismaClientKnownRequestError("Transaction failed due to a write conflict or a deadlock", {
    code: "P2034",
    clientVersion: "test",
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("transaksi: retry deadlock", () => {
  it("memakai batas waktu", async () => {
    $transaction.mockResolvedValue("ok");
    await transaksi(async () => "ok");
    expect($transaction).toHaveBeenCalledWith(expect.any(Function), { maxWait: 5_000, timeout: 10_000 });
  });

  it("deadlock diulang lalu berhasil", async () => {
    $transaction.mockRejectedValueOnce(deadlock()).mockResolvedValueOnce("berhasil");
    await expect(transaksi(async () => "x")).resolves.toBe("berhasil");
    expect($transaction).toHaveBeenCalledTimes(2);
  });

  it("menyerah setelah 3 kali deadlock", async () => {
    $transaction.mockRejectedValue(deadlock());
    await expect(transaksi(async () => "x")).rejects.toMatchObject({ code: "P2034" });
    expect($transaction).toHaveBeenCalledTimes(3);
  });

  it("error lain (mis. aturan bisnis) tidak diulang", async () => {
    $transaction.mockRejectedValue(new Error("Kamar sudah ditempati"));
    await expect(transaksi(async () => "x")).rejects.toThrow("Kamar sudah ditempati");
    expect($transaction).toHaveBeenCalledTimes(1);
  });
});

describe("rate limit upload", () => {
  beforeEach(() => _resetRateLimit());
  const { maks, jendelaMs } = BATAS.upload;

  it(`maksimal ${maks} kali per jendela, per akun`, () => {
    const t = 1_000_000;
    for (let i = 0; i < maks; i++) expect(cobaAmbilJatah("upload", "a", t)).toBe(true);
    expect(cobaAmbilJatah("upload", "a", t)).toBe(false);
    expect(cobaAmbilJatah("upload", "b", t)).toBe(true); // akun lain tidak terdampak
  });

  it("jatah kembali setelah jendela lewat", () => {
    const t = 1_000_000;
    for (let i = 0; i < maks; i++) cobaAmbilJatah("upload", "a", t);
    expect(cobaAmbilJatah("upload", "a", t + jendelaMs - 1)).toBe(false);
    expect(cobaAmbilJatah("upload", "a", t + jendelaMs)).toBe(true);
  });
});

describe("log: tidak membocorkan isi query", () => {
  it("pesan PrismaClientValidationError (bisa memuat input user) tidak ikut dicatat", () => {
    const error = new Prisma.PrismaClientValidationError("Argument noHp: 081234567890 ...", { clientVersion: "test" });
    const hasil = ringkasError(error);
    expect(hasil.error).toBe("PrismaClientValidationError");
    expect(JSON.stringify(hasil)).not.toContain("081234567890");
  });

  it("kode error Prisma ikut dicatat", () => {
    expect(ringkasError(deadlock())).toMatchObject({ kode: "P2034" });
  });
});
