import { describe, expect, it } from "vitest";

import { potongHalaman, uraiHalaman } from "@/lib/halaman";

/** Paginasi daftar (kamar, penghuni, akun, riwayat pembayaran). */
describe("uraiHalaman", () => {
  it("menerima angka halaman yang sah", () => {
    expect(uraiHalaman("1")).toBe(1);
    expect(uraiHalaman("12")).toBe(12);
  });

  it("nilai tidak sah dianggap halaman 1", () => {
    for (const v of [undefined, "", "0", "-2", "1.5", "2abc", "99999", ["2"]]) expect(uraiHalaman(v)).toBe(1);
  });
});

describe("potongHalaman", () => {
  it("menghitung skip dan take per halaman", () => {
    expect(potongHalaman(31, 1, 12)).toEqual({ halaman: 1, jumlahHalaman: 3, skip: 0, take: 12 });
    expect(potongHalaman(31, 3, 12)).toEqual({ halaman: 3, jumlahHalaman: 3, skip: 24, take: 12 });
  });

  it("halaman di luar jangkauan dipindah ke halaman terakhir", () => {
    expect(potongHalaman(31, 9, 12)).toMatchObject({ halaman: 3, skip: 24 });
  });

  it("data kosong tetap satu halaman", () => {
    expect(potongHalaman(0, 4, 20)).toEqual({ halaman: 1, jumlahHalaman: 1, skip: 0, take: 20 });
  });

  it("jumlah pas kelipatan tidak membuat halaman kosong", () => {
    expect(potongHalaman(40, 3, 20)).toMatchObject({ halaman: 2, jumlahHalaman: 2 });
  });
});
