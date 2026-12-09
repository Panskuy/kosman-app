import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { DaftarPengguna } from "@/features/auth/components/DaftarPengguna";
import { ambilDaftarPengguna } from "@/features/auth/server/pengguna-queries";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Akun Pengguna" };

export default async function PenggunaPage() {
  const session = await requirePermission({ user: ["list"] });
  const users = await ambilDaftarPengguna();
  const hanyaPemilik = users.every((u) => u.id === session.user.id);

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Akun Pengguna</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Buat akun Penjaga Kos dan Penghuni, ganti password yang lupa, atau nonaktifkan akun.
          </p>
        </div>
        <Link href="/admin/pengguna/baru" className={buttonStyles()}>
          Buat akun
        </Link>
      </div>

      {hanyaPemilik && (
        <p className="rounded-md border border-dashed border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-600">
          Belum ada akun Penjaga Kos atau Penghuni. Mulai dengan tombol <strong>Buat akun</strong>.
        </p>
      )}

      <DaftarPengguna users={users} currentUserId={session.user.id} />
    </div>
  );
}
