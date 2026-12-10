import "server-only";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";

import { auth } from "@/server/auth/auth";
import { log } from "@/server/log";

import type { RoleDapatDibuat } from "../schemas/pengguna-schema";

/**
 * Pembuatan dan pembatalan akun login, dipakai Server Action modul lain (mis. penghuni).
 * Bukan file "use server": fungsi di sini tidak boleh bisa dipanggil langsung dari browser.
 * Pemanggil wajib sudah memeriksa izin; headers ikut dikirim agar plugin admin memeriksa sesi juga.
 */

export function kodeErrorAuth(error: unknown): string | undefined {
  if (!isAPIError(error)) return undefined;
  const body = error.body as { code?: string } | undefined;
  return body?.code;
}

export type HasilBuatAkun = { ok: true; id: string } | { ok: false; emailDipakai: boolean };

export async function buatAkunLogin(data: {
  name: string;
  email: string;
  password: string;
  role: RoleDapatDibuat;
}): Promise<HasilBuatAkun> {
  try {
    const hasil = await auth.api.createUser({ body: data, headers: await headers() });
    return { ok: true, id: hasil.user.id };
  } catch (error) {
    const kode = kodeErrorAuth(error);
    if (kode === "USER_ALREADY_EXISTS" || kode === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      return { ok: false, emailDipakai: true };
    }
    log.error("buat akun gagal", error, { kode });
    return { ok: false, emailDipakai: false };
  }
}

/** Batalkan akun yang baru dibuat karena langkah berikutnya gagal. Gagal hapus dicatat agar bisa dibereskan manual. */
export async function batalkanAkunLogin(userId: string): Promise<void> {
  try {
    await auth.api.removeUser({ body: { userId }, headers: await headers() });
  } catch (error) {
    log.error("batalkan akun gagal, akun tertinggal tanpa data", error, { userId, kode: kodeErrorAuth(error) });
  }
}
