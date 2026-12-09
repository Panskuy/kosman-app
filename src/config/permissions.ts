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
  penghuni: ["create", "read", "update", "delete", "read-identitas"],
  booking: ["read", "approve"],
  tagihan: ["read-all", "read-own", "pay", "verify"],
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
  tagihan: ["read-all", "verify"],
  komplain: ["read-all", "update-status"],
  pengumuman: ["create", "read"],
  keuangan: ["create", "read", "update", "delete"],
  laporan: ["read", "export"],
  dashboard: ["read"],
});

export const penjaga = ac.newRole({
  kamar: ["update-status"],
  penghuni: ["read"], // tanpa read-identitas: foto KTP/KTM tidak terlihat
  tagihan: ["read-all"],
  komplain: ["read-all", "update-status"],
  pengumuman: ["create", "read"],
  dashboard: ["read"],
});

export const penghuni = ac.newRole({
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

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && value in roles;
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
