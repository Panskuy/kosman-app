import { AdminShell } from "@/components/layout/AdminShell";
import { menuAdminUntuk } from "@/config/navigation";
import { InfoAkun } from "@/features/auth/components/InfoAkun";
import { requireRole } from "@/server/auth/session";

// Semua halaman /admin/* hanya untuk Pemilik dan Penjaga Kos.
// Halaman khusus Pemilik (keuangan, laporan, pengguna) cek lagi dengan requirePermission di page-nya.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role } = await requireRole("pemilik", "penjaga");

  return (
    <AdminShell menu={menuAdminUntuk(role)} akun={<InfoAkun user={user} role={role} />}>
      {children}
    </AdminShell>
  );
}
