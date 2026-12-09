import Link from "next/link";

import { gayaTautan } from "@/components/ui/tautan";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-garis bg-permukaan">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-4 px-4">
          <Link
            href="/kamar"
            className="inline-flex min-h-11 items-center font-display text-xl text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Zanjabila Kos
          </Link>
          <Link href="/login" className={gayaTautan}>
            Masuk
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 sm:py-10">{children}</main>
    </div>
  );
}
