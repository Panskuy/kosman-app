import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { HeaderPublik } from "@/components/layout/HeaderPublik";
import { env } from "@/config/env";
import { isRole, tujuanSetelahLogin } from "@/config/permissions";
import { gayaTautan } from "@/components/ui/tautan";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { TigaPintu } from "@/features/kamar/components/TigaPintu";
import { linkWa } from "@/lib/whatsapp";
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

  const linkBantuan = env.WA_PENGELOLA
    ? linkWa(
        env.WA_PENGELOLA,
        "Halo, saya butuh bantuan untuk masuk ke aplikasi kos.",
      )
    : null;

  return (
    <div className="flex min-h-dvh flex-col bg-brand">
      <HeaderPublik />
      {/* HP: judul, form, pintu berurutan. Layar lebar: judul dan pintu di kiri, form di kanan. */}
      <main className="mx-auto grid w-full max-w-[1120px] flex-1 content-center gap-x-16 gap-y-10 px-4 pt-6 pb-12 lg:grid-cols-2">
        <div className="dari-kiri text-center text-white lg:self-end lg:text-left">
          <h1 className="text-[36px] leading-[42px] sm:text-[48px] sm:leading-[54px]">
            Masuk ke KOSMAN
          </h1>
          <p className="mt-3 text-lg">Login Untuk Mengakses Sistem Kosman</p>
        </div>

        <div className="urut mx-auto w-full max-w-md lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <div className="rounded-[28px] bg-permukaan p-6 sm:p-8">
            <h2 className="mb-5 font-display text-2xl">Selamat datang</h2>
            <LoginForm next={nextPath} />
            <div className="mt-6 border-t border-dashed border-garis-input pt-4 text-sm text-redup">
              <p>
                Belum punya akun atau lupa password? Akun dibuat dan diatur oleh
                pemilik kos.
              </p>
              <p className="mt-1 flex flex-wrap gap-x-5">
                {linkBantuan && (
                  <a
                    href={linkBantuan}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={gayaTautan}
                  >
                    Minta bantuan lewat WhatsApp
                  </a>
                )}
                <Link href="/kamar" className={gayaTautan}>
                  Lihat kamar kosong
                </Link>
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md lg:col-start-1 lg:self-start">
          <TigaPintu />
        </div>
      </main>
    </div>
  );
}
