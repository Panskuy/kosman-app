"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import type { ActionResult } from "@/types/action-result";

const tutupSchema = z.object({ id: z.string().min(1).max(50) });

/** Penghuni menutup pengingat di berandanya. Dibatasi ke notifikasi milik sendiri (cegah IDOR). */
export async function tutupPengingat(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ tagihan: ["read-own"] });
  const parsed = tutupSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return { ok: false, error: "Permintaan tidak valid. Muat ulang halaman." };

  await prisma.notifikasi.updateMany({
    where: { id: parsed.data.id, userId: session.user.id, dibacaPada: null },
    data: { dibacaPada: new Date() },
  });
  revalidatePath("/penghuni/beranda");
  return { ok: true, data: undefined };
}
