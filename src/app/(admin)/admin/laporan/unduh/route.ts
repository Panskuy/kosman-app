import { buatExcel } from "@/features/laporan/server/ekspor-excel";
import { buatPdf } from "@/features/laporan/server/ekspor-pdf";
import { ambilLaporanBulanan } from "@/features/laporan/server/laporan-queries";
import { kunciPeriode, uraiPeriode } from "@/features/pembayaran/periode";
import { requirePermission } from "@/server/auth/session";
import { log } from "@/server/log";
import { cobaAmbilJatah, PESAN_TERLALU_SERING } from "@/server/rate-limit";

const FORMAT = {
  pdf: { tipe: "application/pdf", buat: buatPdf },
  xlsx: { tipe: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buat: buatExcel },
} as const;

function teks(pesan: string, status: number) {
  return new Response(pesan, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** GET /admin/laporan/unduh?periode=2026-12&format=pdf|xlsx */
export async function GET(request: Request) {
  const session = await requirePermission({ laporan: ["read", "export"] });

  const url = new URL(request.url);
  const periode = uraiPeriode(url.searchParams.get("periode"));
  const namaFormat = url.searchParams.get("format");
  if (!periode || (namaFormat !== "pdf" && namaFormat !== "xlsx")) {
    return teks("Parameter periode atau format tidak valid.", 400);
  }

  if (!cobaAmbilJatah("laporan", session.user.id)) return teks(PESAN_TERLALU_SERING, 429);

  const format = FORMAT[namaFormat];
  const laporan = await ambilLaporanBulanan(periode);
  const isi = await format.buat(laporan);

  log.info("laporan keuangan diunduh", { oleh: session.user.id, periode: kunciPeriode(periode), format: namaFormat });

  return new Response(new Uint8Array(isi), {
    headers: {
      "Content-Type": format.tipe,
      "Content-Length": String(isi.byteLength),
      "Content-Disposition": `attachment; filename="laporan-keuangan-${kunciPeriode(periode)}.${namaFormat}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
