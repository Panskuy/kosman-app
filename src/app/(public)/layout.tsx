import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <Link href="/kamar" className="flex flex-col leading-tight">
            <span className="font-semibold tracking-tight">Zanjabila Kos</span>
            <span className="text-xs text-neutral-500">KOSMAN</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex h-11 items-center px-2 text-sm font-medium text-neutral-700 hover:text-neutral-900"
          >
            Masuk
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">{children}</main>
    </div>
  );
}
