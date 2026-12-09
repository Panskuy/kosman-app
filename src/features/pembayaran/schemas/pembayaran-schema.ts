import type { StatusPembayaran, StatusTagihan } from "@prisma/client";
import { z } from "zod";

import type { NadaStatus } from "@/components/ui/Chip";

import { periodeBolehDiterbitkan, samaPeriode, uraiPeriode, type Periode } from "../periode";

/** Bukti transfer: foto atau PDF (ATURAN-KODE §2.4), maks 5 MB. */
export const FORMAT_BUKTI = ["jpg", "png", "webp", "pdf"] as const;

export const STATUS_TAGIHAN_LABEL: Record<StatusTagihan, string> = {
  BELUM_BAYAR: "Belum bayar",
  MENUNGGU_VERIFIKASI: "Menunggu verifikasi",
  LUNAS: "Lunas",
};

export const NADA_TAGIHAN: Record<StatusTagihan, NadaStatus> = {
  BELUM_BAYAR: "danger",
  MENUNGGU_VERIFIKASI: "warn",
  LUNAS: "ok",
};

export const STATUS_PEMBAYARAN_LABEL: Record<StatusPembayaran, string> = {
  MENUNGGU: "Menunggu verifikasi",
  DITERIMA: "Diterima",
  DITOLAK: "Ditolak",
};

export const NADA_PEMBAYARAN: Record<StatusPembayaran, NadaStatus> = {
  MENUNGGU: "warn",
  DITERIMA: "ok",
  DITOLAK: "danger",
};

const id = (pesan: string) => z.string(pesan).trim().min(1, pesan).max(40, pesan);

export const unggahBuktiSchema = z.object({ tagihanId: id("Tagihan tidak valid") });

export const verifikasiSchema = z.object({ pembayaranId: id("Pembayaran tidak valid") });

export const tolakSchema = z.object({
  pembayaranId: id("Pembayaran tidak valid"),
  alasan: z
    .string("Tulis alasan penolakan")
    .trim()
    .min(5, "Tulis alasan penolakan, minimal 5 karakter")
    .max(300, "Maksimal 300 karakter"),
});

/** Periode yang diterbitkan: hanya bulan lalu, bulan ini, atau bulan depan (WIB). */
export function terbitkanSchema(sekarang = new Date()) {
  return z.object({
    periode: z
      .string("Pilih periode")
      .transform((v, ctx): Periode => {
        const p = uraiPeriode(v);
        if (!p || !periodeBolehDiterbitkan(sekarang).some((b) => samaPeriode(b, p))) {
          ctx.addIssue({ code: "custom", message: "Pilih bulan lalu, bulan ini, atau bulan depan" });
          return z.NEVER;
        }
        return p;
      }),
  });
}

/** Nomor halaman dari URL (?halaman=2). Nilai aneh kembali ke halaman 1. */
export function uraiHalaman(nilai: unknown): number {
  const n = typeof nilai === "string" && /^\d{1,4}$/.test(nilai) ? Number(nilai) : 1;
  return n >= 1 ? n : 1;
}
