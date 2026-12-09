"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { log } from "@/server/log";
import { cobaAmbilJatah, PESAN_TERLALU_SERING } from "@/server/rate-limit";
import type { ActionResult } from "@/types/action-result";

import { buatPengumumanSchema } from "../schemas/pengumuman-schema";

/** Pemilik atau Penjaga menerbitkan pengumuman untuk semua penghuni. */
export async function buatPengumuman(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ pengumuman: ["create"] });
  if (!cobaAmbilJatah("pengumuman", session.user.id)) return { ok: false, error: PESAN_TERLALU_SERING };

  const parsed = buatPengumumanSchema.safeParse({ judul: formData.get("judul"), isi: formData.get("isi") });
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali isian form.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  try {
    // Penulis selalu dari sesi, tidak dari input.
    await prisma.pengumuman.create({
      data: { judul: parsed.data.judul, isi: parsed.data.isi, penulisId: session.user.id },
      select: { id: true },
    });
  } catch (error) {
    log.error("gagal menerbitkan pengumuman", error);
    return { ok: false, error: "Gagal menyimpan. Coba lagi." };
  }

  revalidatePath("/admin/pengumuman");
  revalidatePath("/penghuni", "layout");
  return { ok: true, data: undefined, message: "Pengumuman diterbitkan. Penghuni melihatnya di beranda." };
}
