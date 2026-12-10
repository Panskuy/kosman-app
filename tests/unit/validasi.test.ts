import { describe, expect, it } from "vitest";

import { formatUkuran, kamarSchema, ubahStatusSchema } from "@/features/kamar/schemas/kamar-schema";
import {
  hariJatuhTempoDari,
  keluarkanSchema,
  normalisasiNoHp,
  tambahPenghuniSchema,
} from "@/features/penghuni/schemas/penghuni-schema";

describe("kamarSchema", () => {
  const dasar = { nomor: "A1", tipe: "AC", harga: "1500000", fasilitas: "", deskripsi: "" };
  const parse = (ubah: object) => kamarSchema.safeParse({ ...dasar, ...ubah });

  it.each([
    ["Rp 1.500.000", 1_500_000],
    ["1.500.000", 1_500_000],
    ["750000", 750_000],
  ])("harga %j -> %d", (harga, hasil) => {
    const r = parse({ harga });
    expect(r.success && r.data.harga).toBe(hasil);
  });

  it.each(["", "0", "-5000", "abc", "1,5jt", "1.500.000,50", "100000001"])("harga %j ditolak", (harga) => {
    expect(parse({ harga }).success).toBe(false);
  });

  it.each([
    ["3", "4", 300, 400],
    ["3,5", "2.75", 350, 275],
    ["3,5 m", " 4 ", 350, 400],
  ])("ukuran %j x %j -> %d x %d cm", (panjangCm, lebarCm, p, l) => {
    const r = parse({ panjangCm, lebarCm });
    expect(r.success && [r.data.panjangCm, r.data.lebarCm]).toEqual([p, l]);
  });

  it("ukuran boleh dikosongkan keduanya (atau tidak dikirim)", () => {
    for (const r of [parse({ panjangCm: "", lebarCm: "" }), parse({})]) {
      expect(r.success && [r.data.panjangCm, r.data.lebarCm]).toEqual([null, null]);
    }
  });

  it("ukuran hanya satu sisi ditolak di sisi yang kosong", () => {
    const r = parse({ panjangCm: "3", lebarCm: "" });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues.map((i) => i.path[0])).toEqual(["lebarCm"]);
  });

  it.each(["0", "0,5", "21", "350", "3,555", "-3", "3x4", "abc"])("sisi %j ditolak", (panjangCm) => {
    expect(parse({ panjangCm, lebarCm: "3" }).success).toBe(false);
  });

  it("formatUkuran menulis sisi dan luas", () => {
    expect(formatUkuran({ panjangCm: 300, lebarCm: 350 })).toBe("3 × 3,5 m (10,5 m²)");
    expect(formatUkuran({ panjangCm: null, lebarCm: 350 })).toBeNull();
  });

  it("fasilitas: satu per baris, dirapikan, tanpa duplikat", () => {
    const r = parse({ fasilitas: "Kasur\r\n\n  Lemari \nKasur\n" });
    expect(r.success && r.data.fasilitas).toEqual(["Kasur", "Lemari"]);
  });

  it("fasilitas lebih dari 20 ditolak", () => {
    const fasilitas = Array.from({ length: 21 }, (_, i) => `f${i}`).join("\n");
    expect(parse({ fasilitas }).success).toBe(false);
  });

  it.each(["<b>1</b>", "1;DROP", "   ", "x".repeat(21)])("nomor %j ditolak", (nomor) => {
    expect(parse({ nomor }).success).toBe(false);
  });

  it("tipe di luar AC/NON_AC ditolak", () => {
    expect(parse({ tipe: "VIP" }).success).toBe(false);
  });

  it("field di luar skema (status, id) dibuang, tidak ikut ke database", () => {
    const r = parse({ status: "TERISI", id: "palsu" });
    expect(r.success && r.data).not.toHaveProperty("status");
    expect(r.success && r.data).not.toHaveProperty("id");
  });

  it("deskripsi kosong disimpan sebagai null", () => {
    const r = parse({ deskripsi: "   " });
    expect(r.success && r.data.deskripsi).toBeNull();
  });

  it("status baru wajib salah satu status kamar", () => {
    expect(ubahStatusSchema.safeParse({ kamarId: "k", statusLama: "KOSONG", statusBaru: "RUSAK" }).success).toBe(false);
  });
});

describe("data penghuni", () => {
  const dasar = {
    name: "Budi Santoso",
    email: "budi@contoh.com",
    password: "rahasia-123",
    kamarId: "k1",
    noHp: "081234567890",
    jenisIdentitas: "KTP",
    jenisKelamin: "LAKI_LAKI",
    kontakDaruratNama: "Ibu",
    kontakDaruratHp: "081311112222",
    kontakDaruratHubungan: "Orang tua",
    tanggalMasuk: "2026-12-09",
  };
  const parse = (ubah: object) => tambahPenghuniSchema.safeParse({ ...dasar, ...ubah });

  it.each([
    ["0812-3456-7890", "081234567890"],
    ["+62 812 3456 7890", "081234567890"],
    ["6281234567890", "081234567890"],
    ["(0812) 3456.7890", "081234567890"],
  ])("normalisasi nomor HP %j", (masuk, hasil) => {
    expect(normalisasiNoHp(masuk)).toBe(hasil);
    const r = parse({ noHp: masuk });
    expect(r.success && r.data.noHp).toBe(hasil);
  });

  it.each([undefined, "", "L", "PRIA"])("jenis kelamin %j ditolak", (jenisKelamin) => {
    expect(parse({ jenisKelamin }).success).toBe(false);
  });

  it.each(["0812", "08abc12345", "0212345678", "", "0812345678901234"])("nomor HP %j ditolak", (noHp) => {
    expect(parse({ noHp }).success).toBe(false);
  });

  it.each(["2026-02-30", "2027-02-29", "2026-13-01", "09-12-2026", "", "2099-01-01", "1999-12-31"])(
    "tanggal %j ditolak",
    (tanggalMasuk) => {
      expect(parse({ tanggalMasuk }).success).toBe(false);
    },
  );

  it("tanggal kabisat yang sah diterima", () => {
    expect(keluarkanSchema.safeParse({ penghuniId: "p", tanggalKeluar: "2024-02-29" }).success).toBe(true);
  });

  it.each([
    ["2026-12-01", 1],
    ["2026-12-15", 15],
    ["2026-12-28", 28],
    ["2026-12-29", 28],
    ["2026-12-31", 28],
  ])("jatuh tempo dari tanggal masuk %s = tanggal %d (asumsi Q6)", (tgl, hari) => {
    expect(hariJatuhTempoDari(new Date(`${tgl}T00:00:00Z`))).toBe(hari);
  });

  it("data akun, kamar, dan hubungan kontak darurat wajib diisi", () => {
    const r = parse({ name: "", email: "", password: "", kamarId: null, kontakDaruratHubungan: " " });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(
      expect.arrayContaining(["name", "email", "password", "kamarId", "kontakDaruratHubungan"]),
    );
  });

  it("email login disimpan huruf kecil", () => {
    const r = parse({ email: " Budi@Contoh.COM " });
    expect(r.success && r.data.email).toBe("budi@contoh.com");
  });

  it("path file identitas dan jatuh tempo dari form diabaikan", () => {
    const r = parse({ fotoIdentitasPath: "privat/identitas/x.jpg", hariJatuhTempo: 99 });
    expect(r.success && r.data).not.toHaveProperty("fotoIdentitasPath");
    expect(r.success && r.data).not.toHaveProperty("hariJatuhTempo");
  });
});

describe("ganti password sendiri", async () => {
  const { gantiPasswordSchema } = await import("@/features/auth/schemas/pengguna-schema");
  const parse = (v: object) => gantiPasswordSchema.safeParse({ passwordLama: "lama-12345", passwordBaru: "baru-12345", konfirmasi: "baru-12345", ...v });
  const pathError = (v: object) => {
    const r = parse(v);
    return r.success ? [] : r.error.issues.map((i) => i.path[0]);
  };

  it("valid", () => expect(parse({}).success).toBe(true));
  it("konfirmasi beda", () => expect(pathError({ konfirmasi: "lain-12345" })).toContain("konfirmasi"));
  it("password baru sama dengan lama", () => expect(pathError({ passwordBaru: "lama-12345", konfirmasi: "lama-12345" })).toContain("passwordBaru"));
  it("password baru terlalu pendek", () => expect(pathError({ passwordBaru: "pendek", konfirmasi: "pendek" })).toContain("passwordBaru"));
  it("password lama kosong", () => expect(pathError({ passwordLama: "" })).toContain("passwordLama"));
});
