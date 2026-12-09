/**
 * Perkecil foto di browser sebelum diunggah (hanya dipakai di komponen client).
 *
 * Alasannya: batas body Server Action 6 MB (next.config.ts), sedangkan foto HP sering 3-5 MB
 * per foto. Sisi terpanjang dibatasi 1600 px lalu disimpan ulang sebagai JPEG, cukup untuk melihat
 * kerusakan. Menyimpan ulang lewat canvas juga membuang metadata EXIF, termasuk lokasi GPS.
 * Jika browser gagal memproses, file asli dikirim apa adanya; server tetap memvalidasi.
 */
const SISI_MAKS = 1600;
const KUALITAS = 0.82;

export async function perkecilFoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const gambar = await createImageBitmap(file, { imageOrientation: "from-image" });
    const skala = Math.min(1, SISI_MAKS / Math.max(gambar.width, gambar.height));
    const lebar = Math.round(gambar.width * skala);
    const tinggi = Math.round(gambar.height * skala);

    const canvas = document.createElement("canvas");
    canvas.width = lebar;
    canvas.height = tinggi;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(gambar, 0, 0, lebar, tinggi);
    gambar.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", KUALITAS));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
