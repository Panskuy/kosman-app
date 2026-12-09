import "server-only";

/**
 * Pembatas laju sederhana di memori (sliding window per kunci).
 * Cukup untuk satu proses Node di satu VPS. Jika nanti aplikasi dijalankan
 * di lebih dari satu proses/server, ganti penyimpanannya ke database/Redis.
 *
 * Login TIDAK memakai ini; login dibatasi oleh Better Auth (lihat server/auth/auth.ts).
 */
type Aturan = { maks: number; jendelaMs: number };

export const BATAS = {
  /** upload foto kamar / KTP: cegah disk VPS penuh karena upload beruntun */
  upload: { maks: 30, jendelaMs: 10 * 60_000 },
  /** buat komplain: cegah tiket spam dari satu akun (tiap tiket bisa membawa beberapa foto) */
  komplain: { maks: 10, jendelaMs: 60 * 60_000 },
  /** terbitkan pengumuman: cegah beranda penghuni dibanjiri jika akun pengelola disalahgunakan */
  pengumuman: { maks: 20, jendelaMs: 60 * 60_000 },
  /** unduh laporan PDF/Excel: pembuatan berkas cukup berat untuk CPU VPS */
  laporan: { maks: 30, jendelaMs: 10 * 60_000 },
} as const satisfies Record<string, Aturan>;

const KUNCI_MAKS = 10_000; // pengaman memori

const catatan = new Map<string, number[]>();

function bersihkan(sekarang: number) {
  const jendelaTerpanjang = Math.max(...Object.values(BATAS).map((a) => a.jendelaMs));
  for (const [kunci, waktu] of catatan) {
    if (waktu.every((t) => sekarang - t > jendelaTerpanjang)) catatan.delete(kunci);
  }
}

/**
 * Catat satu percobaan. `false` jika batas terlampaui (percobaan ini tidak dihitung).
 * @param kunci mis. `upload:${userId}`
 */
export function cobaAmbilJatah(jenis: keyof typeof BATAS, kunci: string, sekarang = Date.now()): boolean {
  const { maks, jendelaMs } = BATAS[jenis];
  const id = `${jenis}:${kunci}`;
  const waktu = (catatan.get(id) ?? []).filter((t) => sekarang - t < jendelaMs);

  if (waktu.length >= maks) {
    catatan.set(id, waktu);
    return false;
  }
  waktu.push(sekarang);
  catatan.set(id, waktu);

  if (catatan.size > KUNCI_MAKS) bersihkan(sekarang);
  return true;
}

export const PESAN_TERLALU_SERING = "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";

/** Hanya untuk unit test. */
export function _resetRateLimit() {
  catatan.clear();
}
