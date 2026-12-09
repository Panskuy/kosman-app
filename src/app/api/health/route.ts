import { prisma } from "@/server/db/prisma";
import { log } from "@/server/log";

// Selalu dijalankan saat diminta, tidak pernah dari cache.
export const dynamic = "force-dynamic";

const BATAS_MS = 3_000;

/**
 * Health check untuk uptime monitor / reverse proxy / Docker.
 * Publik, jadi sengaja tidak memuat detail apa pun (versi, nama DB, pesan error).
 * 200 = aplikasi dan database siap; 503 = database tidak bisa dihubungi.
 */
export async function GET() {
  const mulai = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`, // tagged template: tidak ada input, tidak ada celah SQL injection
      new Promise((_, gagal) => {
        timer = setTimeout(() => gagal(new Error("timeout")), BATAS_MS);
      }),
    ]);
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    log.error("health check gagal", error, { durasiMs: Date.now() - mulai });
    return Response.json({ status: "error" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  } finally {
    clearTimeout(timer);
  }
}
