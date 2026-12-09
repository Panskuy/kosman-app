import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";

import { isRole, roleHasPermission, type Permission, type Role } from "@/config/permissions";

import { auth } from "./auth";

/** Sesi user saat ini (di-cache per request). null jika belum login. */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** Wajib login. Jika belum, redirect ke /login. */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!isRole(session.user.role)) forbidden();
  return { ...session, role: session.user.role as Role };
}

/** Wajib login dengan salah satu role yang diberikan. */
export async function requireRole(...allowed: Role[]) {
  const session = await requireSession();
  if (!allowed.includes(session.role)) forbidden();
  return session;
}

/**
 * Wajib punya izin tertentu (matriks di src/config/permissions.ts).
 * Pakai ini di SETIAP Server Action dan route handler, bukan hanya di UI.
 *
 * @example await requirePermission({ keuangan: ["create"] });
 */
export async function requirePermission(permission: Permission) {
  const session = await requireSession();
  if (!roleHasPermission(session.role, permission)) forbidden();
  return session;
}
