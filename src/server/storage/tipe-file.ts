/** Ekstensi file yang dikenal sistem beserta MIME type-nya. */
export const TIPE_FILE = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
} as const;

export type EkstensiFile = keyof typeof TIPE_FILE;

export const UKURAN_MAKS_UPLOAD = 5 * 1024 * 1024; // 5 MB

function cocok(bytes: Uint8Array, offset: number, pola: number[]) {
  return pola.every((b, i) => bytes[offset + i] === b);
}

/**
 * Deteksi tipe file dari isinya (magic bytes), BUKAN dari nama file atau
 * `file.type` kiriman browser yang bisa dipalsukan.
 */
export function deteksiTipe(bytes: Uint8Array): EkstensiFile | null {
  if (cocok(bytes, 0, [0xff, 0xd8, 0xff])) return "jpg";
  if (cocok(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // "RIFF" .... "WEBP"
  if (cocok(bytes, 0, [0x52, 0x49, 0x46, 0x46]) && cocok(bytes, 8, [0x57, 0x45, 0x42, 0x50])) return "webp";
  // "%PDF-"
  if (cocok(bytes, 0, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf";
  return null;
}
