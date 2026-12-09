/**
 * Ubah nomor WhatsApp yang ditulis bebas ("0812-3456-7890", "+62 812 3456 7890")
 * ke bentuk yang diterima wa.me: hanya angka, diawali kode negara ("6281234567890").
 * Mengembalikan null jika hasilnya bukan nomor yang masuk akal.
 */
export function rapikanNomorWa(nilai: string): string | null {
  let angka = nilai.replace(/\D/g, "");
  if (angka.startsWith("0")) angka = `62${angka.slice(1)}`;
  else if (angka.startsWith("8")) angka = `62${angka}`;
  // E.164: paling panjang 15 digit. Nomor Indonesia terpendek (62 + 9 digit) = 11 digit.
  return /^[1-9]\d{9,14}$/.test(angka) ? angka : null;
}

/** Link yang membuka obrolan WhatsApp ke `nomor` dengan pesan sudah terisi. */
export function linkWa(nomor: string, pesan: string): string {
  return `https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`;
}
