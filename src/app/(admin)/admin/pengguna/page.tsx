import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { Paginasi } from "@/components/ui/Paginasi";
import { DaftarPengguna } from "@/features/auth/components/DaftarPengguna";
import { ambilDaftarPengguna } from "@/features/auth/server/pengguna-queries";
import { uraiHalaman } from "@/lib/halaman";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Akun Pengguna" };

type Props = { searchParams: Promise<{ halaman?: string | string[] }> };

export default async function PenggunaPage({ searchParams }: Props) {
  const session = await requirePermission({ user: ["list"] });
  const { users, total, halaman, jumlahHalaman } = await ambilDaftarPengguna(uraiHalaman((await searchParams).halaman));
  const hanyaPemilik = total <= 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="kepala-admin flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-9">Akun Pengguna</h1>
          <p className="mt-1 text-sm text-redup">
            Buat akun Penjaga Kos, ganti password yang lupa, atau nonaktifkan akun. Akun penghuni dibuat dari menu
            Penghuni bersama data huniannya.
          </p>
        </div>
        <Link href="/admin/pengguna/baru" className={buttonStyles()}>
          Buat akun penjaga
        </Link>
      </div>

      {hanyaPemilik && (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4 text-sm">
          Belum ada akun Penjaga Kos atau Penghuni. Pilih Buat akun untuk membuat akun pertama.
        </p>
      )}

      <DaftarPengguna users={users} currentUserId={session.user.id} />

      <Paginasi
        label="Halaman daftar akun"
        halaman={halaman}
        jumlahHalaman={jumlahHalaman}
        href={(n) => `/admin/pengguna?halaman=${n}`}
      />
    </div>
  );
}
