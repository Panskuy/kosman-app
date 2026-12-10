import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

/**
 * Matriks hak akses KOSMAN (TASKS.md §1).
 * Dipakai oleh plugin admin Better Auth dan oleh helper `requirePermission` di server.
 * Aman diimpor dari client (tidak ada kode server di sini).
 */
export const statement = {
  ...defaultStatements, // user & session: kelola akun (plugin admin)
  kamar: ["create", "update", "delete", "update-status"],
  // read-own = data hunian milik sendiri (halaman Profil penghuni), tanpa foto identitas
  penghuni: ["create", "read", "update", "delete", "read-identitas", "read-own"],
  booking: ["read", "approve"],
  // create = terbitkan tagihan bulanan; read-riwayat = riwayat pembayaran beserta bukti transfer
  tagihan: ["create", "read-all", "read-riwayat", "read-own", "pay", "verify"],
  komplain: ["create", "read-all", "update-status"],
  pengumuman: ["create", "read"],
  keuangan: ["create", "read", "update", "delete"],
  laporan: ["read", "export"],
  dashboard: ["read"],
} as const;

export const ac = createAccessControl(statement);

export const pemilik = ac.newRole({
  ...adminAc.statements,
  kamar: ["create", "update", "delete", "update-status"],
  penghuni: ["create", "read", "update", "delete", "read-identitas"],
  booking: ["read", "approve"],
  tagihan: ["create", "read-all", "read-riwayat", "verify"],
  komplain: ["read-all", "update-status"],
  pengumuman: ["create", "read"],
  keuangan: ["create", "read", "update", "delete"],
  laporan: ["read", "export"],
  dashboard: ["read"],
});

export const penjaga = ac.newRole({
  kamar: ["update-status"],
  penghuni: ["read"], // tanpa read-identitas: foto KTP/KTM tidak terlihat
  // ASUMSI (TASKS.md §9 Q2): Penjaga melihat status bayar, tanpa riwayat dan bukti transfer.
  tagihan: ["read-all"],
  komplain: ["read-all", "update-status"],
  pengumuman: ["create", "read"],
  dashboard: ["read"],
});

export const penghuni = ac.newRole({
  penghuni: ["read-own"],
  tagihan: ["read-own", "pay"],
  komplain: ["create"],
  pengumuman: ["read"],
});

export const roles = { pemilik, penjaga, penghuni };

export type Role = keyof typeof roles;
export const ROLES = Object.keys(roles) as Role[];

export type Permission = {
  [K in keyof typeof statement]?: (typeof statement)[K][number][];
};

export const ROLE_LABEL: Record<Role, string> = {
  pemilik: "Pemilik",
  penjaga: "Penjaga Kos",
  penghuni: "Penghuni",
};

export function isRole(value: unknown): value is Role {
  // hasOwn, bukan `in`: "constructor"/"__proto__" ikut terhitung oleh `in` karena warisan Object.
  return typeof value === "string" && Object.hasOwn(roles, value);
}

/** Cek izin tanpa memanggil server, mis. untuk menyembunyikan tombol di UI. */
export function roleHasPermission(role: unknown, permission: Permission): boolean {
  if (!isRole(role)) return false;
  return roles[role].authorize(permission).success;
}

/** Halaman awal setelah login, per role. */
export const HOME_BY_ROLE: Record<Role, string> = {
  pemilik: "/admin/dashboard",
  penjaga: "/admin/dashboard",
  penghuni: "/penghuni/beranda",
};

/** Area URL yang boleh dibuka tiap role. */
const AREA_BY_ROLE: Record<Role, string> = {
  pemilik: "/admin",
  penjaga: "/admin",
  penghuni: "/penghuni",
};

/**
 * Tujuan redirect setelah login. Parameter `next` (dari URL) hanya dipakai jika
 * berupa path internal di area role tersebut; selain itu kembali ke halaman awal.
 * Mencegah open redirect (?next=https://situs-jahat) dan redirect ke area role lain.
 */
export function tujuanSetelahLogin(role: unknown, next?: string | null): string {
  if (!isRole(role)) return "/login";
  const home = HOME_BY_ROLE[role];
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return home;

  const base = "http://kosman.local";
  let url: URL;
  try {
    url = new URL(next, base);
  } catch {
    return home;
  }
  if (url.origin !== base) return home;

  const area = AREA_BY_ROLE[role];
  const masukArea = url.pathname === area || url.pathname.startsWith(`${area}/`);
  return masukArea ? `${url.pathname}${url.search}` : home;
}
