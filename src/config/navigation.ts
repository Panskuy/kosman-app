import { roleHasPermission, type Permission, type Role } from "./permissions";

export type MenuItem = {
  href: string;
  label: string;
  /** Izin minimum untuk melihat menu. Halamannya tetap wajib requirePermission sendiri. */
  izin: Permission;
  /**
   * false = halaman belum dibuat, menu disembunyikan agar tidak ada link mati.
   * Ubah ke true di commit yang sama dengan pembuatan halamannya.
   */
  siap: boolean;
};

export type MenuGroup = { label: string; items: MenuItem[] };

/** Seluruh menu area /admin (Pemilik & Penjaga Kos). */
const MENU_ADMIN: MenuGroup[] = [
  {
    label: "Operasional",
    items: [
      { href: "/admin/dashboard", label: "Dashboard Kamar", izin: { dashboard: ["read"] }, siap: true },
      { href: "/admin/kamar", label: "Kamar", izin: { kamar: ["update-status"] }, siap: true },
      { href: "/admin/penghuni", label: "Penghuni", izin: { penghuni: ["read"] }, siap: true },
      { href: "/admin/booking", label: "Booking", izin: { booking: ["read"] }, siap: false },
      { href: "/admin/pembayaran", label: "Pembayaran", izin: { tagihan: ["read-all"] }, siap: true },
      { href: "/admin/komplain", label: "Komplain", izin: { komplain: ["read-all"] }, siap: false },
      { href: "/admin/pengumuman", label: "Pengumuman", izin: { pengumuman: ["create"] }, siap: false },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { href: "/admin/keuangan", label: "Pemasukan & Pengeluaran", izin: { keuangan: ["read"] }, siap: false },
      { href: "/admin/laporan", label: "Laporan Bulanan", izin: { laporan: ["read"] }, siap: false },
    ],
  },
  {
    label: "Pengaturan",
    items: [{ href: "/admin/pengguna", label: "Akun Pengguna", izin: { user: ["list"] }, siap: true }],
  },
];

/**
 * Tab area /penghuni (DESIGN.md §6.8). Hanya halaman yang sudah ada;
 * tambahkan Komplain di commit yang sama dengan pembuatan halamannya (1.4.4).
 */
export const MENU_PENGHUNI = [
  { href: "/penghuni/beranda", label: "Beranda" },
  { href: "/penghuni/tagihan", label: "Tagihan" },
  { href: "/penghuni/profil", label: "Profil" },
] as const;

/** Menu yang boleh dilihat role ini dan halamannya sudah ada. Grup kosong dibuang. */
export function menuAdminUntuk(role: Role): MenuGroup[] {
  return MENU_ADMIN.map((group) => ({
    label: group.label,
    items: group.items.filter((item) => item.siap && roleHasPermission(role, item.izin)),
  })).filter((group) => group.items.length > 0);
}
