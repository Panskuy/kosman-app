import { describe, expect, it } from "vitest";

import { pesanWaKamar } from "@/features/kamar/pesan-wa";
import { linkWa, rapikanNomorWa } from "@/lib/whatsapp";

describe("rapikanNomorWa", () => {
  it.each([
    ["081234567890", "6281234567890"],
    ["0812-3456-7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["6281234567890", "6281234567890"],
    ["81234567890", "6281234567890"],
  ])("%s menjadi %s", (masuk, keluar) => {
    expect(rapikanNomorWa(masuk)).toBe(keluar);
  });

  it.each(["", "abc", "0812", "1234567890123456789"])("menolak %j", (nilai) => {
    expect(rapikanNomorWa(nilai)).toBeNull();
  });
});

describe("linkWa", () => {
  it("menyandikan pesan, termasuk baris baru dan tanda &", () => {
    const link = linkWa("6281234567890", "Halo & salam\nbaris dua");
    expect(link).toBe("https://wa.me/6281234567890?text=Halo%20%26%20salam%0Abaris%20dua");
    expect(new URL(link).searchParams.get("text")).toBe("Halo & salam\nbaris dua");
  });
});

describe("pesanWaKamar", () => {
  const kamar = {
    nomor: "B012",
    tipe: "NON_AC" as const,
    harga: 1_600_000,
    status: "KOSONG" as const,
    panjangCm: 400,
    lebarCm: 450,
  };
  const url = "https://kos.contoh/kamar/b012";

  it("kamar kosong: pesan memesan berisi nomor, harga, ukuran, link, dan isian nama", () => {
    const pesan = pesanWaKamar(kamar, url);
    expect(pesan).toContain("saya mau pesan kamar ini");
    expect(pesan).toContain("*Kamar B012*");
    expect(pesan).toMatch(/Harga: Rp\s?1\.600\.000 \/ bulan/);
    expect(pesan).toContain("Ukuran: 4 × 4,5 m");
    expect(pesan).toContain(url);
    expect(pesan).toContain("Nama: ");
    expect(pesan).toContain("Rencana mulai tinggal: ");
  });

  it("ukuran belum diisi: baris ukuran tidak ada", () => {
    expect(pesanWaKamar({ ...kamar, panjangCm: null, lebarCm: null }, url)).not.toContain("Ukuran");
  });

  it.each(["TERBOOKING", "TERISI"] as const)("kamar %s: bertanya kapan kosong, bukan memesan", (status) => {
    const pesan = pesanWaKamar({ ...kamar, status }, url);
    expect(pesan).toContain("kapan kamar ini kosong lagi");
    expect(pesan).not.toContain("mau pesan");
    expect(pesan).not.toContain("Nama: ");
  });
});
