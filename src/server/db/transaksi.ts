import "server-only";

import { Prisma } from "@prisma/client";

import { log } from "@/server/log";

import { prisma } from "./prisma";

const PERCOBAAN_MAKS = 3;
const JEDA_AWAL_MS = 50;

/** P2034: transaksi gagal karena deadlock / bentrok tulis. Aman diulang dari awal. */
function bisaDiulang(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";
}

const tidur = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Pengganti `prisma.$transaction(fn)` untuk semua perubahan multi-tabel:
 * - batas waktu: menunggu koneksi maks 5 detik, transaksi maks 10 detik
 *   (transaksi yang macet tidak menahan koneksi pool selamanya)
 * - deadlock (P2034) diulang otomatis maks 3x dengan jeda yang naik eksponensial + acak,
 *   agar dua proses yang bentrok tidak langsung bentrok lagi
 *
 * `fn` bisa dijalankan lebih dari sekali, jadi jangan taruh efek di luar database
 * (simpan/hapus file, kirim email) di dalamnya.
 */
export async function transaksi<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let percobaan = 1; ; percobaan++) {
    try {
      return await prisma.$transaction(fn, { maxWait: 5_000, timeout: 10_000 });
    } catch (error) {
      if (!bisaDiulang(error) || percobaan >= PERCOBAAN_MAKS) throw error;
      const jeda = JEDA_AWAL_MS * 2 ** (percobaan - 1) * (1 + Math.random());
      log.warn("transaksi diulang", { percobaan, jedaMs: Math.round(jeda) });
      await tidur(jeda);
    }
  }
}
