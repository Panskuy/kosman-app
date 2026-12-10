import { describe, expect, it } from "vitest";

import { menuAdminUntuk } from "@/config/navigation";
import { isRole, roleHasPermission, tujuanSetelahLogin, type Permission } from "@/config/permissions";

describe("matriks izin (TASKS.md §1)", () => {
  const kasus: [string, Permission, { pemilik: boolean; penjaga: boolean; penghuni: boolean }][] = [
    ["lihat foto KTP", { penghuni: ["read-identitas"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["lihat data penghuni", { penghuni: ["read"] }, { pemilik: true, penjaga: true, penghuni: false }],
    ["lihat data hunian sendiri", { penghuni: ["read-own"] }, { pemilik: false, penjaga: false, penghuni: true }],
    ["ubah data penghuni", { penghuni: ["update"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["tambah kamar", { kamar: ["create"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["ubah status kamar", { kamar: ["update-status"] }, { pemilik: true, penjaga: true, penghuni: false }],
    ["lihat semua tagihan", { tagihan: ["read-all"] }, { pemilik: true, penjaga: true, penghuni: false }],
    ["verifikasi pembayaran", { tagihan: ["verify"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["bayar tagihan sendiri", { tagihan: ["pay"] }, { pemilik: false, penjaga: false, penghuni: true }],
    ["lihat tagihan sendiri", { tagihan: ["read-own"] }, { pemilik: false, penjaga: false, penghuni: true }],
    ["terbitkan tagihan", { tagihan: ["create"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["riwayat pembayaran + bukti", { tagihan: ["read-riwayat"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["laporan keuangan", { laporan: ["read"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["kelola akun", { user: ["create"] }, { pemilik: true, penjaga: false, penghuni: false }],
    ["buat komplain", { komplain: ["create"] }, { pemilik: false, penjaga: false, penghuni: true }],
    ["ubah status komplain", { komplain: ["update-status"] }, { pemilik: true, penjaga: true, penghuni: false }],
  ];

  it.each(kasus)("%s", (_nama, izin, harapan) => {
    expect(roleHasPermission("pemilik", izin)).toBe(harapan.pemilik);
    expect(roleHasPermission("penjaga", izin)).toBe(harapan.penjaga);
    expect(roleHasPermission("penghuni", izin)).toBe(harapan.penghuni);
  });

  it("role tidak dikenal tidak punya izin apa pun", () => {
    for (const role of [null, undefined, "", "admin", "PEMILIK", "pemilik ", "__proto__", "constructor"]) {
      expect(isRole(role)).toBe(false);
      expect(roleHasPermission(role, { penghuni: ["read"] })).toBe(false);
    }
  });
});

describe("tujuanSetelahLogin: cegah open redirect", () => {
  it("tanpa next: ke beranda role", () => {
    expect(tujuanSetelahLogin("pemilik")).toBe("/admin/dashboard");
    expect(tujuanSetelahLogin("penjaga")).toBe("/admin/dashboard");
    expect(tujuanSetelahLogin("penghuni")).toBe("/penghuni/beranda");
  });

  it("next yang sah di area role dipakai", () => {
    expect(tujuanSetelahLogin("pemilik", "/admin/kamar?status=KOSONG")).toBe("/admin/kamar?status=KOSONG");
    expect(tujuanSetelahLogin("penghuni", "/penghuni/tagihan")).toBe("/penghuni/tagihan");
  });

  it.each([
    "https://jahat.com",
    "//jahat.com",
    "/\\jahat.com",
    "\\\\jahat.com",
    "/admin@jahat.com",
    "javascript:alert(1)",
    "/penghuni/beranda", // pemilik tidak diarahkan ke area penghuni
    "/adminx",
    "/admin/../penghuni",
    "",
  ])("next %j untuk pemilik ditolak", (next) => {
    expect(tujuanSetelahLogin("pemilik", next)).toBe("/admin/dashboard");
  });

  it("penghuni tidak bisa diarahkan ke /admin", () => {
    expect(tujuanSetelahLogin("penghuni", "/admin/pengguna")).toBe("/penghuni/beranda");
  });
});

describe("menu admin per role", () => {
  const href = (role: "pemilik" | "penjaga") => menuAdminUntuk(role).flatMap((g) => g.items.map((i) => i.href));

  it("penjaga tidak melihat menu akun pengguna maupun keuangan", () => {
    const menu = href("penjaga");
    expect(menu).toContain("/admin/kamar");
    expect(menu).toContain("/admin/penghuni");
    expect(menu).not.toContain("/admin/pengguna");
    expect(menu).not.toContain("/admin/keuangan");
    expect(menu).not.toContain("/admin/laporan");
  });

  it("pemilik melihat akun pengguna", () => {
    expect(href("pemilik")).toContain("/admin/pengguna");
  });
});
