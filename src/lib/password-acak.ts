// Tanpa karakter yang mudah tertukar saat dibacakan/diketik ulang: 0 O o 1 l I i
const KARAKTER = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Password acak yang aman secara kriptografis, untuk password awal / reset. */
export function buatPasswordAcak(panjang = 10): string {
  // Rejection sampling: buang byte di atas kelipatan terbesar agar setiap karakter berpeluang sama.
  const batas = 256 - (256 % KARAKTER.length);
  let hasil = "";
  while (hasil.length < panjang) {
    const bytes = crypto.getRandomValues(new Uint8Array(panjang * 2));
    for (const b of bytes) {
      if (b < batas) hasil += KARAKTER[b % KARAKTER.length];
      if (hasil.length === panjang) break;
    }
  }
  return hasil;
}
