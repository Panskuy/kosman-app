import { requireRole } from "@/server/auth/session";

// Semua halaman /admin/* hanya untuk Pemilik dan Penjaga Kos.
// Halaman khusus Pemilik (keuangan, laporan) cek lagi dengan requirePermission di page-nya.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("pemilik", "penjaga");
  return children;
}
