// Menyalin berkas OCR (tesseract.js) dari node_modules ke public/ocr supaya dilayani
// dari domain sendiri. Foto KTP/KTM diproses di browser admin, tidak dikirim ke CDN.
// Dijalankan otomatis sebelum `npm run dev` dan `npm run build`.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const akar = join(dirname(fileURLToPath(import.meta.url)), "..");
const tujuan = join(akar, "public", "ocr");
mkdirSync(tujuan, { recursive: true });

const berkas = [
  ["node_modules/tesseract.js/dist/worker.min.js", "worker.min.js"],
  // Mesin LSTM saja (oem 1); varian dipilih worker sesuai dukungan SIMD browser.
  ["node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm.js"],
  ["node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"],
  ["node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"],
  // Model bahasa Indonesia versi best_int (lebih kecil, akurasi setara untuk LSTM).
  ["node_modules/@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz", "ind.traineddata.gz"],
];

for (const [asal, nama] of berkas) copyFileSync(join(akar, asal), join(tujuan, nama));
console.log(`OCR: ${berkas.length} berkas disalin ke public/ocr`);
