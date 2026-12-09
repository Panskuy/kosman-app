"use server";

import "server-only";

import { isAPIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/server/auth/auth";
import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { log } from "@/server/log";
import type { ActionResult } from "@/types/action-result";

import {
  buatAkunSchema,
  ROLE_DAPAT_DIBUAT,
  resetPasswordSchema,
  userIdSchema,
} from "../schemas/pengguna-schema";

const PATH_DAFTAR = "/admin/pengguna";

function kodeError(error: unknown): string | undefined {
  if (!isAPIError(error)) return undefined;
  const body = error.body as { code?: string } | undefined;
  return body?.code;
}

/**
 * Akun yang boleh diubah lewat halaman ini: hanya Penjaga & Penghuni, dan bukan diri sendiri.
 * ID target datang dari form, jadi WAJIB dicek ulang di server.
 */
async function ambilTargetYangBolehDiubah(userId: string, pemanggilId: string) {
  if (userId === pemanggilId) return null;
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, role: true },
  });
  if (!target || !ROLE_DAPAT_DIBUAT.some((r) => r === target.role)) return null;
  return target;
}

// ---------------------------------------------------------------------------

export async function buatAkun(
  _prev: ActionResult<{ id: string; email: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ id: string; email: string }>> {
  await requirePermission({ user: ["create"] });

  const parsed = buatAkunSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali isian form.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { name, email, role, password } = parsed.data;

  let id: string;
  try {
    // headers ikut dikirim agar plugin admin juga memeriksa izin sesi pemanggil.
    const hasil = await auth.api.createUser({ body: { name, email, password, role }, headers: await headers() });
    id = hasil.user.id;
  } catch (error) {
    const kode = kodeError(error);
    if (kode === "USER_ALREADY_EXISTS" || kode === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      return { ok: false, error: "Email sudah dipakai akun lain.", fieldErrors: { email: ["Email sudah dipakai akun lain"] } };
    }
    log.error("buatAkun gagal", error, { kode });
    return { ok: false, error: "Gagal membuat akun. Coba lagi." };
  }

  revalidatePath(PATH_DAFTAR);
  return { ok: true, data: { id, email } };
}

export async function resetPassword(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requirePermission({ user: ["set-password"] });

  const parsed = resetPasswordSchema.safeParse({
    userId: formData.get("userId"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali isian form.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const target = await ambilTargetYangBolehDiubah(parsed.data.userId, session.user.id);
  if (!target) return { ok: false, error: "Akun tidak ditemukan atau tidak dapat diubah." };

  try {
    const h = await headers();
    await auth.api.setUserPassword({ body: { userId: target.id, newPassword: parsed.data.password }, headers: h });
    // setUserPassword tidak mengeluarkan sesi lama; keluarkan manual agar password lama tidak bisa dipakai lagi.
    await auth.api.revokeUserSessions({ body: { userId: target.id }, headers: h });
  } catch (error) {
    log.error("resetPassword gagal", error, { kode: kodeError(error), targetId: target.id });
    return { ok: false, error: "Gagal mengganti password. Coba lagi." };
  }

  return { ok: true, data: undefined, message: `Password ${target.name} berhasil diganti.` };
}

export async function ubahStatusAkun(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requirePermission({ user: ["ban"] });

  const userId = userIdSchema.safeParse(formData.get("userId"));
  const aksi = z.enum(["nonaktifkan", "aktifkan"]).safeParse(formData.get("aksi"));
  if (!userId.success || !aksi.success) return { ok: false, error: "Permintaan tidak valid." };

  const target = await ambilTargetYangBolehDiubah(userId.data, session.user.id);
  if (!target) return { ok: false, error: "Akun tidak ditemukan atau tidak dapat diubah." };

  try {
    const h = await headers();
    if (aksi.data === "nonaktifkan") {
      // banUser juga menghapus semua sesi akun tersebut.
      await auth.api.banUser({ body: { userId: target.id, banReason: "Dinonaktifkan oleh pemilik" }, headers: h });
    } else {
      await auth.api.unbanUser({ body: { userId: target.id }, headers: h });
    }
  } catch (error) {
    log.error("ubahStatusAkun gagal", error, { kode: kodeError(error), targetId: target.id });
    return { ok: false, error: "Gagal mengubah status akun. Coba lagi." };
  }

  revalidatePath(PATH_DAFTAR);
  const pesan = aksi.data === "nonaktifkan" ? "dinonaktifkan" : "diaktifkan kembali";
  return { ok: true, data: undefined, message: `Akun ${target.name} ${pesan}.` };
}
