import { z } from "zod";

export const JUDUL_MAKS = 100;
export const ISI_MAKS = 2000;

/** Baris baru Windows disamakan, dan lebih dari satu baris kosong berturut-turut diringkas. */
export function rapikanIsi(isi: string): string {
  return isi.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export const buatPengumumanSchema = z.object({
  judul: z
    .string("Judul wajib diisi")
    .trim()
    .min(5, "Judul minimal 5 karakter")
    .max(JUDUL_MAKS, `Judul maksimal ${JUDUL_MAKS} karakter`),
  isi: z
    .string("Isi pengumuman wajib diisi")
    .transform(rapikanIsi)
    .pipe(z.string().min(10, "Isi pengumuman minimal 10 karakter").max(ISI_MAKS, `Isi maksimal ${ISI_MAKS} karakter`)),
});
