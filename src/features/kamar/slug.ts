/**
 * Slug URL kamar, diturunkan dari nomor kamar: "A3" → "a3", "Lt. 2-05" → "lt-2-05".
 * Huruf besar/kecil, spasi, dan tanda baca tidak membedakan slug, jadi "A 3" dan "a-3"
 * menghasilkan slug yang sama. Kolom slug unik, sehingga keduanya tidak bisa dipakai bersamaan.
 * Migrasi 20261209120000_kamar_slug mengisi slug kamar lama dengan aturan yang sama.
 */
export function slugKamar(nomor: string): string {
  return nomor
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const POLA_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Saring parameter URL sebelum dipakai query: hanya bentuk slug yang sah. */
export function slugKamarSah(nilai: string): boolean {
  return nilai.length <= 80 && POLA_SLUG.test(nilai);
}
