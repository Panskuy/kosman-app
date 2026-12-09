import "server-only";

import { prisma } from "@/server/db/prisma";

import { jatuhTempoPeriode, wajibDitagih, type Periode } from "../periode";

/** Pengaman: Zanjabila Kos jauh di bawah ini, jadi batas ini hanya mencegah query tanpa batas. */
const BATAS_PENGHUNI = 1000;

/**
 * Buat tagihan bulanan untuk semua penghuni aktif yang wajib ditagih pada periode ini.
 * Nominal = harga kamar saat ini. Aman dijalankan berulang atau bersamaan: tagihan yang sudah ada
 * dilewati oleh unique (penghuniId, tahun, bulan). Dipakai oleh tombol Pemilik dan nanti oleh cron.
 *
 * Bukan Server Action: hanya dipanggil dari kode server yang sudah memeriksa izin.
 */
export async function terbitkanTagihanPeriode(periode: Periode): Promise<{ dibuat: number }> {
  const penghuni = await prisma.penghuni.findMany({
    where: { tanggalKeluar: null, kamarId: { not: null } },
    select: { id: true, tanggalMasuk: true, hariJatuhTempo: true, kamar: { select: { harga: true } } },
    take: BATAS_PENGHUNI,
  });

  const data = penghuni.flatMap((p) =>
    p.kamar && wajibDitagih(p, periode)
      ? [
          {
            penghuniId: p.id,
            tahun: periode.tahun,
            bulan: periode.bulan,
            nominal: p.kamar.harga,
            jatuhTempo: jatuhTempoPeriode(periode, p.hariJatuhTempo),
          },
        ]
      : [],
  );
  if (data.length === 0) return { dibuat: 0 };

  const { count } = await prisma.tagihan.createMany({ data, skipDuplicates: true });
  return { dibuat: count };
}
