import "server-only";

import { isiPengingat, rentangPengingat, tautanTagihan } from "@/features/pembayaran/pengingat";
import { hariIniWib } from "@/features/pembayaran/periode";
import { prisma } from "@/server/db/prisma";
import { transaksi } from "@/server/db/transaksi";
import { log } from "@/server/log";

/** Batas tagihan per sekali jalan, supaya satu panggilan tidak menahan koneksi terlalu lama. */
const BATAS_PER_JALAN = 500;

export type HasilPengingat = { ditemukan: number; terkirim: number; gagal: number };

/**
 * Pengingat tagihan H-3 (TASKS.md 1.4.3), lewat notifikasi in-app di beranda penghuni.
 * Dipanggil penjadwal harian lewat /api/cron/pengingat-tagihan.
 *
 * Aman dipanggil berulang (mis. cron jalan dua kali, atau dua proses bersamaan):
 * `pengingatTerkirimPada` diisi dengan syarat masih kosong, di transaksi yang sama dengan
 * pembuatan notifikasi. Tagihan yang sudah diingatkan tidak pernah diingatkan lagi.
 */
export async function kirimPengingatTagihan(sekarang = new Date()): Promise<HasilPengingat> {
  const hariIni = hariIniWib(sekarang);
  const { dari, sampai } = rentangPengingat(hariIni);

  const tagihan = await prisma.tagihan.findMany({
    where: {
      status: "BELUM_BAYAR",
      pengingatTerkirimPada: null,
      jatuhTempo: { gte: dari, lte: sampai },
    },
    select: {
      id: true,
      tahun: true,
      bulan: true,
      nominal: true,
      jatuhTempo: true,
      penghuni: { select: { userId: true } },
    },
    orderBy: { jatuhTempo: "asc" },
    take: BATAS_PER_JALAN,
  });

  let terkirim = 0;
  let gagal = 0;
  for (const t of tagihan) {
    const { judul, pesan } = isiPengingat(t, hariIni);
    try {
      const dikirim = await transaksi(async (tx) => {
        const { count } = await tx.tagihan.updateMany({
          where: { id: t.id, status: "BELUM_BAYAR", pengingatTerkirimPada: null },
          data: { pengingatTerkirimPada: sekarang },
        });
        if (count !== 1) return false; // sudah diingatkan proses lain, atau sudah dibayar
        await tx.notifikasi.create({
          data: { userId: t.penghuni.userId, tipe: "PENGINGAT_TAGIHAN", judul, pesan, tautan: tautanTagihan(t.id) },
          select: { id: true },
        });
        return true;
      });
      if (dikirim) terkirim++;
    } catch (error) {
      // Satu tagihan gagal tidak menghentikan yang lain; dicoba lagi pada jalan berikutnya.
      gagal++;
      log.error("pengingat tagihan gagal", error, { tagihanId: t.id });
    }
  }

  const hasil = { ditemukan: tagihan.length, terkirim, gagal };
  log.info("pengingat tagihan selesai", { ...hasil, hariIni: hariIni.toISOString().slice(0, 10) });
  return hasil;
}
