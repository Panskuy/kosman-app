import Link from "next/link";

import { gayaTautan } from "@/components/ui/tautan";

export default function Forbidden() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-[30px] leading-9">Akses ditolak</h1>
      <p className="text-sm text-redup">Akun Anda tidak memiliki izin untuk membuka halaman ini.</p>
      <Link href="/" className={gayaTautan}>
        Kembali ke beranda
      </Link>
    </main>
  );
}
