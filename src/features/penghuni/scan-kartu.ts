import type { PSM, Worker } from "tesseract.js";

import { bacaKartu, type HasilBacaKartu } from "./ocr-identitas";

/**
 * OCR foto KTP/KTM di browser admin (tesseract.js). Foto tidak dikirim ke layanan luar:
 * mesin dan model bahasa dilayani dari /ocr (disalin oleh scripts/salin-ocr.mjs).
 * Hanya untuk komponen client; modul tesseract dimuat saat scan pertama.
 */

export type TahapScan = "menyiapkan" | "membaca";
type Lapor = (tahap: TahapScan, progres: number, percobaan: number) => void;

let pekerja: Promise<Worker> | null = null;
let laporTahap: ((tahap: TahapScan, progres: number) => void) | null = null;

function ambilPekerja(): Promise<Worker> {
  if (!pekerja) {
    pekerja = import("tesseract.js").then(({ createWorker, OEM }) =>
      createWorker("ind", OEM.LSTM_ONLY, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr",
        langPath: "/ocr",
        workerBlobURL: false,
        logger: (m) => {
          if (m.status === "recognizing text") laporTahap?.("membaca", m.progress);
          else laporTahap?.("menyiapkan", 0);
        },
      }),
    );
    // Gagal dimuat (mis. jaringan putus): coba lagi pada scan berikutnya.
    pekerja.catch(() => {
      pekerja = null;
    });
  }
  return pekerja;
}

/**
 * Abu-abu lalu kontras diregangkan: 1% piksel tergelap jadi hitam, 40% piksel teranget
 * jadi putih. Motif latar KTP (biru muda, tulisan "KARTU TANDA PENDUDUK" samar) ikut
 * memutih, sehingga tinggal teks cetak yang gelap.
 */
function perjelasTeks(d: ImageData): void {
  const px = d.data;
  const hist = new Array<number>(256).fill(0);
  for (let i = 0; i < px.length; i += 4) {
    const y = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    px[i] = y;
    hist[y]++;
  }
  const n = px.length / 4;
  let bawah = 0;
  let atas = 255;
  for (let jumlah = 0; jumlah + hist[bawah] < n * 0.01 && bawah < 255; bawah++) jumlah += hist[bawah];
  for (let jumlah = 0; jumlah + hist[atas] < n * 0.4 && atas > bawah; atas--) jumlah += hist[atas];
  const rentang = Math.max(1, atas - bawah);
  for (let i = 0; i < px.length; i += 4) {
    const v = Math.max(0, Math.min(255, ((px[i] - bawah) * 255) / rentang));
    px[i] = px[i + 1] = px[i + 2] = v;
  }
}

/**
 * Ukuran diseragamkan ke sekitar 1800 px sisi panjang: foto HP (4000 px) diperkecil supaya
 * cepat, foto kecil (mis. 600 px) diperbesar karena huruf yang terlalu kecil sering salah baca.
 */
async function siapkanGambar(file: File): Promise<{ olahan: Blob; asli: Blob }> {
  const gambar = await createImageBitmap(file);
  const skala = 1800 / Math.max(gambar.width, gambar.height);
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  const ctx = kanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    gambar.close();
    return { olahan: file, asli: file };
  }
  const keBlob = () => new Promise<Blob>((ok) => kanvas.toBlob((b) => ok(b ?? file), "image/png"));
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();
  const asli = await keBlob();
  const data = ctx.getImageData(0, 0, kanvas.width, kanvas.height);
  perjelasTeks(data);
  ctx.putImageData(data, 0, 0);
  return { olahan: await keBlob(), asli };
}

/**
 * Urutan percobaan, berhenti begitu jenis kartu dan nama didapat. Mode "satu blok" dan
 * "satu kolom" paling cocok untuk tata letak label : isi di KTP; mode "teks tersebar" dan
 * gambar asli menjadi cadangan untuk KTM yang tata letaknya beragam atau berlatar gelap.
 */
const PERCOBAAN: { gambar: "olahan" | "asli"; psm: `${PSM}` }[] = [
  { gambar: "olahan", psm: "6" },
  { gambar: "olahan", psm: "4" },
  { gambar: "olahan", psm: "11" },
  { gambar: "asli", psm: "3" },
];

export const TIPE_BISA_DISCAN = ["image/jpeg", "image/png", "image/webp"];

export async function scanKartu(file: File, onTahap: Lapor): Promise<HasilBacaKartu> {
  let percobaan = 1;
  const lapor = (tahap: TahapScan, progres: number) => onTahap(tahap, progres, percobaan);
  laporTahap = lapor;
  try {
    onTahap("menyiapkan", 0, 1);
    const [worker, gambar] = await Promise.all([ambilPekerja(), siapkanGambar(file)]);
    let terbaik: HasilBacaKartu = { jenis: null, nama: null, jenisKelamin: null, kampus: null };
    for (const [i, p] of PERCOBAAN.entries()) {
      percobaan = i + 1;
      await worker.setParameters({ tessedit_pageseg_mode: p.psm as PSM });
      const { data } = await worker.recognize(gambar[p.gambar]);
      const hasil = bacaKartu(data.text);
      // Jenis dari percobaan mana pun; nama hanya dari percobaan yang jenisnya sama.
      const jenis = terbaik.jenis ?? hasil.jenis;
      terbaik = {
        jenis,
        kampus: terbaik.kampus ?? (hasil.jenis === jenis ? hasil.kampus : null),
        nama: terbaik.nama ?? (hasil.jenis === jenis ? hasil.nama : null),
        jenisKelamin: terbaik.jenisKelamin ?? (hasil.jenis === jenis ? hasil.jenisKelamin : null),
      };
      // KTM umumnya tidak mencetak jenis kelamin, jadi tidak perlu menunggu.
      if (terbaik.jenis && terbaik.nama && (terbaik.jenisKelamin || terbaik.jenis === "KTM")) break;
    }
    return terbaik;
  } finally {
    if (laporTahap === lapor) laporTahap = null;
  }
}

/** Dipanggil saat form ditutup supaya worker tidak tertinggal di memori. */
export function hentikanScan(): void {
  const lama = pekerja;
  pekerja = null;
  laporTahap = null;
  void lama?.then((w) => w.terminate()).catch(() => undefined);
}
