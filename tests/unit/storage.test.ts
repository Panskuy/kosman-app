import { describe, expect, it } from "vitest";

import { bacaFile, hapusFile, simpanFile, uraikanKey, validasiUpload } from "@/server/storage";
import { deteksiTipe } from "@/server/storage/tipe-file";

const NAMA = "0123456789abcdef0123456789abcdef";
// PNG 1x1 yang sah
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

describe("uraikanKey: tolak key yang tidak sah", () => {
  it("key sah", () => {
    expect(uraikanKey(`publik/kamar/${NAMA}.jpg`)).toEqual({
      visibilitas: "publik",
      folder: "kamar",
      nama: `${NAMA}.jpg`,
      ext: "jpg",
    });
  });

  it.each([
    `publik/kamar/../../.env`,
    `publik/../privat/${NAMA}.jpg`,
    `publik/kamar/..%2F..%2F.env`,
    `rahasia/kamar/${NAMA}.jpg`,
    `publik/Kamar/${NAMA}.jpg`,
    `publik/kamar/${NAMA}.svg`,
    `publik/kamar/${NAMA}.html`,
    `publik/kamar/${NAMA}.jpg.exe`,
    `publik/kamar/sub/${NAMA}.jpg`,
    `publik/kamar/${NAMA.toUpperCase()}.jpg`,
    `publik\\kamar\\${NAMA}.jpg`,
    "",
  ])("%j", (key) => {
    expect(uraikanKey(key)).toBeNull();
  });
});

describe("deteksiTipe: dari isi file, bukan nama", () => {
  it("mengenali PNG, JPEG, WebP, PDF", () => {
    expect(deteksiTipe(PNG)).toBe("png");
    expect(deteksiTipe(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(12).fill(0)]))).toBe("jpg");
    expect(deteksiTipe(new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBPVP8 ")]))).toBe("webp");
    expect(deteksiTipe(new Uint8Array(Buffer.from("%PDF-1.7\n%...")))).toBe("pdf");
  });

  it.each([
    ["HTML", "<html><script>alert(1)</script></html>"],
    ["SVG", "<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>"],
    ["teks", "halo"],
    ["kosong", ""],
  ])("%s ditolak", (_nama, isi) => {
    expect(deteksiTipe(new Uint8Array(Buffer.from(isi)))).toBeNull();
  });
});

describe("validasiUpload", () => {
  it("file HTML yang dinamai .jpg ditolak", async () => {
    const file = new File(["<html><script>alert(1)</script></html>"], "foto.jpg", { type: "image/jpeg" });
    const r = await validasiUpload(file, ["jpg", "png", "webp"]);
    expect(r.ok).toBe(false);
  });

  it("PDF ditolak jika hanya foto yang diizinkan", async () => {
    const file = new File(["%PDF-1.7 isi"], "ktp.jpg");
    expect((await validasiUpload(file, ["jpg", "png"])).ok).toBe(false);
  });

  it("lebih dari 5 MB ditolak", async () => {
    const besar = new Uint8Array(5 * 1024 * 1024 + 1);
    besar.set(PNG);
    const r = await validasiUpload(new File([besar], "besar.png"), ["png"]);
    expect(r.ok).toBe(false);
  });

  it("bukan file / file kosong ditolak", async () => {
    expect((await validasiUpload("teks", ["png"])).ok).toBe(false);
    expect((await validasiUpload(null, ["png"])).ok).toBe(false);
    expect((await validasiUpload(new File([], "a.png"), ["png"])).ok).toBe(false);
  });

  it("PNG sah diterima, ekstensi dari isi", async () => {
    const r = await validasiUpload(new File([PNG], "nama-apa-saja.jpg"), ["png"]);
    expect(r.ok && r.ext).toBe("png");
  });
});

describe("simpan, baca, hapus file", () => {
  it("nama dibuat server dan file bisa dibaca lalu dihapus", async () => {
    const key = await simpanFile({ bytes: PNG, ext: "png", visibilitas: "privat", folder: "uji" });
    expect(key).toMatch(/^privat\/uji\/[a-f0-9]{32}\.png$/);
    expect(await bacaFile(key)).toEqual(PNG);

    await hapusFile(key);
    expect(await bacaFile(key)).toBeNull();
    await expect(hapusFile(key)).resolves.toBeUndefined(); // hapus dua kali tidak error
  });

  it("folder tidak sah ditolak", async () => {
    await expect(simpanFile({ bytes: PNG, ext: "png", visibilitas: "publik", folder: "../luar" })).rejects.toThrow();
  });
});
