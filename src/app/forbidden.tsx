import Link from "next/link";

export default function Forbidden() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">Akses ditolak</h1>
      <p className="text-sm text-neutral-600">Akun Anda tidak memiliki izin untuk membuka halaman ini.</p>
      <Link href="/" className="text-sm underline">
        Kembali ke beranda
      </Link>
    </main>
  );
}
