import { PenghuniShell } from "@/components/layout/PenghuniShell";
import { requireRole } from "@/server/auth/session";

// Semua halaman /penghuni/* hanya untuk akun Penghuni.
export default async function PenghuniLayout({ children }: { children: React.ReactNode }) {
  await requireRole("penghuni");
  return <PenghuniShell>{children}</PenghuniShell>;
}
