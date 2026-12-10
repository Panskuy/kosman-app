import { createHash, timingSafeEqual } from "node:crypto";

import { env } from "@/config/env";
import { kirimPengingatTagihan } from "@/server/jobs/pengingat-tagihan";
import { log } from "@/server/log";

export const dynamic = "force-dynamic";

/** Bandingkan dalam waktu tetap supaya kunci tidak bisa ditebak dari lama respons. */
function kunciCocok(diberikan: string | null, kunci: string): boolean {
  if (!diberikan) return false;
  const a = createHash("sha256").update(diberikan).digest();
  const b = createHash("sha256").update(kunci).digest();
  return timingSafeEqual(a, b);
}

/**
 * Pengingat tagihan H-3. Dipanggil penjadwal server (crontab) sekali sehari:
 *   curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/pengingat-tagihan
 * Tanpa sesi login, jadi dilindungi CRON_SECRET (ATURAN-KODE §2.5).
 */
export async function POST(request: Request) {
  if (!env.CRON_SECRET) {
    log.warn("cron pengingat dipanggil tetapi CRON_SECRET kosong");
    return Response.json({ status: "nonaktif" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null;
  if (!kunciCocok(token, env.CRON_SECRET)) {
    log.warn("cron pengingat ditolak: kunci salah");
    return Response.json({ status: "ditolak" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const hasil = await kirimPengingatTagihan();
    return Response.json({ status: "ok", ...hasil }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    log.error("cron pengingat gagal", error);
    return Response.json({ status: "error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
