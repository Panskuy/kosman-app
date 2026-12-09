import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { isRole, tujuanSetelahLogin } from "@/config/permissions";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { getSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Masuk" };

type Props = { searchParams: Promise<{ next?: string | string[] }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;

  // Sudah login: langsung ke halaman sesuai role.
  const session = await getSession();
  if (session && isRole(session.user.role)) {
    redirect(tujuanSetelahLogin(session.user.role, nextPath));
  }

  return (
    <main className="flex min-h-dvh items-start justify-center px-4 py-12 sm:items-center sm:py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <p className="text-sm font-medium text-brand">Zanjabila Kos</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Masuk ke KOSMAN</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Untuk pemilik, penjaga kos, dan penghuni.
          </p>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <LoginForm next={nextPath} />
        </div>

        <p className="mt-6 text-sm text-neutral-600">
          Belum punya akun atau lupa password? Akun dibuat dan diatur oleh pemilik kos, silakan
          hubungi pemilik kos.
        </p>
      </div>
    </main>
  );
}
