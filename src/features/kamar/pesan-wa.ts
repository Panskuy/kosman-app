import type { StatusKamar, TipeKamar } from "@prisma/client";

import { formatUkuran, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { formatRupiah } from "@/lib/format";

type KamarPesan = {
  nomor: string;
  tipe: TipeKamar;
  harga: number;
  status: StatusKamar;
  panjangCm: number | null;
  lebarCm: number | null;
};

/**
 * Isi awal pesan WhatsApp dari halaman detail kamar. Calon penghuni tinggal melengkapi
 * nama dan tanggal mulai, lalu kirim. Teks *...* tampil tebal di WhatsApp.
 * Kamar yang tidak kosong mendapat pesan bertanya kapan tersedia, bukan pesan memesan.
 */
export function pesanWaKamar(kamar: KamarPesan, url: string): string {
  const ukuran = formatUkuran(kamar);
  const rincian = [
    `*Kamar ${kamar.nomor}* (${TIPE_KAMAR_LABEL[kamar.tipe]})`,
    `Harga: ${formatRupiah(kamar.harga)} / bulan`,
    ...(ukuran ? [`Ukuran: ${ukuran}`] : []),
    url,
  ].join("\n");

  if (kamar.status !== "KOSONG") {
    return [
      "Halo Zanjabila Kos, saya tertarik dengan kamar ini:",
      "",
      rincian,
      "",
      "Kira-kira kapan kamar ini kosong lagi? Kalau ada kamar lain yang mirip dan sedang kosong, boleh dikabari juga.",
      "",
      "Terima kasih.",
    ].join("\n");
  }

  return [
    "Halo Zanjabila Kos, saya mau pesan kamar ini:",
    "",
    rincian,
    "",
    "Nama: ",
    "Rencana mulai tinggal: ",
    "",
    "Apakah kamar ini masih tersedia? Kalau iya, bagaimana langkah selanjutnya untuk memesan?",
    "",
    "Terima kasih.",
  ].join("\n");
}
