/**
 * Membaca teks hasil OCR foto kartu identitas: menebak jenis kartu (KTP atau KTM)
 * dan mengambil nama pemiliknya. Murni teks, tanpa OCR, supaya bisa diuji.
 *
 * Hasil OCR tidak pernah 100% benar. Nama yang dikembalikan di sini hanya isian awal;
 * admin tetap mencocokkannya dengan kartu sebelum menyimpan.
 */

export type JenisKartu = "KTP" | "KTM";

export type JenisKelaminKartu = "LAKI_LAKI" | "PEREMPUAN";

export type HasilBacaKartu = {
  jenis: JenisKartu | null;
  nama: string | null;
  /** Dari baris "Jenis Kelamin" di KTP. KTM umumnya tidak mencetaknya. */
  jenisKelamin: JenisKelaminKartu | null;
  /** Baris nama perguruan tinggi (KTM), untuk ditampilkan ke admin. */
  kampus: string | null;
};

/** Kata umum nama perguruan tinggi di Indonesia. Dicocokkan tanpa spasi. */
const KATA_KAMPUS = ["UNIVERSITAS", "INSTITUT", "POLITEKNIK", "SEKOLAHTINGGI", "AKADEMI"];

/** Label kolom di KTP elektronik. Dicocokkan tanpa spasi dan tanda baca. */
const LABEL_KTP = [
  "TEMPATTGLLAHIR",
  "JENISKELAMIN",
  "GOLDARAH",
  "RTRW",
  "KELDESA",
  "KECAMATAN",
  "AGAMA",
  "STATUSPERKAWINAN",
  "PEKERJAAN",
  "KEWARGANEGARAAN",
  "BERLAKUHINGGA",
];

/** Baris yang jelas bukan nama orang (judul kartu, label, nama instansi). */
const BUKAN_NAMA = [
  "KARTU",
  "MAHASISWA",
  "PENDUDUK",
  "PROVINSI",
  "KABUPATEN",
  "KOTA",
  "FAKULTAS",
  "PROGRAM",
  "STUDI",
  "JURUSAN",
  "PRODI",
  "ALAMAT",
  "BERLAKU",
  "REPUBLIK",
  "INDONESIA",
  ...KATA_KAMPUS,
  "SEKOLAH",
  "TINGGI",
];

function rapat(teks: string): string {
  return teks.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Jarak edit sederhana, untuk label yang sering salah baca ("NAMA" jadi "NAMIA", "NEMA"). */
function jarak(a: string, b: string): number {
  const baris = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let kiri = i;
    let diag = i - 1;
    for (let j = 1; j <= b.length; j++) {
      const atas = baris[j];
      const nilai = Math.min(atas + 1, kiri + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = atas;
      baris[j] = nilai;
      kiri = nilai;
    }
  }
  return baris[b.length];
}

function barisTeks(teks: string): string[] {
  return teks
    .split(/\r?\n/)
    .map((b) => b.toUpperCase().replace(/\s+/g, " ").trim())
    .filter((b) => b.length > 0);
}

/** Pemisah antara label dan isi yang biasa muncul di hasil OCR, termasuk tanda kutip. */
const PEMISAH = /^[\s:;=.,_|\-"'\u201C\u201D\u201E\u201F]+/;

/**
 * Membersihkan calon nama: hanya huruf, spasi, titik, koma, apostrof, tanda hubung.
 * Salah baca yang umum diperbaiki ("GUOHU!I" jadi "GUOHUI", "BUD!" jadi "BUDI",
 * angka 0/1/5 di tengah huruf), potongan sampah di ujung dibuang.
 */
export function rapikanNama(mentah: string): string | null {
  const kata = mentah
    .toUpperCase()
    .replace(/(^|\s)[!|]+(?=\s|$)/g, " ")
    .replace(/!(?=[IL])/g, "")
    .replace(/!/g, "I")
    .replace(/[|"\u201C\u201D\u201E\u201F]/g, " ")
    .split(/\s+/)
    // Token tanpa huruf (mis. "8" dari garis tepi foto) dibuang.
    .map((k) => (/[A-Z]/.test(k) ? k.replace(/0/g, "O").replace(/1/g, "I").replace(/5/g, "S") : ""))
    .map((k) => k.replace(/[^A-Z.,'-]/g, "").replace(/^[.,'-]+|[,'-]+$/g, ""))
    .filter((k) => k.length > 0);

  // Buang potongan satu huruf di ujung kanan (mis. "BUDI SANTOSO I" dari garis tepi),
  // tapi pertahankan inisial di depan seperti "M. RIZKI".
  while (kata.length > 1 && /^[A-Z]$/.test(kata[kata.length - 1])) kata.pop();

  const nama = kata.join(" ").replace(/\s+([.,])/g, "$1").trim();
  const jumlahHuruf = nama.replace(/[^A-Z]/g, "").length;
  if (jumlahHuruf < 3) return null;
  return nama
    .toLowerCase()
    .replace(/(^|[\s.-])([a-z])/g, (_, pemisah: string, huruf: string) => pemisah + huruf.toUpperCase());
}

/**
 * Apakah baris berisi label "Nama". Mengembalikan isi setelah label, atau null.
 * Di depan label boleh ada 1-2 potongan sampah pendek dari tepi kartu ("1 Nama", "pr Nama").
 */
function nilaiLabelNama(baris: string): string | null {
  const kata = baris.split(" ");
  for (let lewati = 0; lewati <= 2 && lewati < kata.length; lewati++) {
    if (lewati > 0 && kata[lewati - 1].replace(/[^A-Z0-9]/g, "").length > 2) break;
    const cocok = /^[^A-Z0-9]*([A-Z0-9]{3,6})(?![A-Z0-9])(.*)$/.exec(kata.slice(lewati).join(" "));
    if (!cocok) continue;
    // Salah baca OCR yang umum: "rn" untuk "m", angka 0 dan 4 untuk O dan A.
    const label = cocok[1].replace(/RN/g, "M").replace(/0/g, "O").replace(/4/g, "A");
    const pas = label === "NAMA" || label === "NAME";
    // Label yang salah baca satu huruf hanya diterima bila diikuti pemisah (titik dua atau
    // tanda kutip), supaya nama orang seperti "NANA SURYANA" tidak dikira label.
    if (!pas && (jarak(label, "NAMA") > 1 || !/^\s*[:;="\u201C\u201D\u201E\u201F]/.test(cocok[2]))) continue;
    // "NAMA MAHASISWA :" atau "NAMA LENGKAP :"
    const sisa = cocok[2].replace(/^\s*(MAHASISWA|LENGKAP)\b/, "");
    return sisa.replace(PEMISAH, "").trim();
  }
  return null;
}

/** Baris NIK: label NIK dengan deretan angka, atau deretan angka sepanjang NIK (16 digit). */
function barisNik(baris: string): boolean {
  const r = rapat(baris);
  return /^NIK$/.test(r) || (r.includes("NIK") && /\d{8,}/.test(r)) || /\d{15,}/.test(r);
}

function miripNama(baris: string): boolean {
  if (/\d/.test(baris)) return false;
  const r = rapat(baris);
  if (BUKAN_NAMA.some((k) => r.includes(k))) return false;
  if (LABEL_KTP.some((k) => r.includes(k))) return false;
  const kata = baris.split(" ").filter((k) => /[A-Z]{2,}/.test(k));
  return kata.length >= 1 && kata.length <= 6 && r.length >= 4;
}

function ambilNamaDariLabel(baris: string[]): string | null {
  for (let i = 0; i < baris.length; i++) {
    const nilai = nilaiLabelNama(baris[i]);
    if (nilai === null) continue;
    const nama = rapikanNama(nilai);
    if (nama) return nama;
    // Label dan isi terbaca di baris terpisah.
    const berikut = baris[i + 1];
    if (berikut && miripNama(berikut)) return rapikanNama(berikut);
  }
  return null;
}

function ambilNamaKtp(baris: string[]): string | null {
  const dariLabel = ambilNamaDariLabel(baris);
  if (dariLabel) return dariLabel;
  // Label "Nama" tidak terbaca: di KTP nama ada tepat di bawah baris NIK.
  // Label NIK dan angkanya kadang terbaca di baris terpisah; baris tanpa huruf dilewati.
  const iNik = baris.findIndex(barisNik);
  if (iNik < 0) return null;
  for (const b of baris.slice(iNik + 1, iNik + 4)) {
    if (barisNik(b) || !/[A-Z]{2}/.test(b)) continue;
    return miripNama(b) ? rapikanNama(b) : null;
  }
  return null;
}

function ambilNamaKtm(baris: string[]): string | null {
  const dariLabel = ambilNamaDariLabel(baris);
  if (dariLabel) return dariLabel;
  // Tanpa label: banyak KTM mencetak nama tepat di atas atau di bawah NIM/NPM.
  const iNim = baris.findIndex((b) => /^(NIM|NPM|NRP|NIRM)(\d|$)/.test(rapat(b)));
  if (iNim >= 0) {
    for (const i of [iNim - 1, iNim + 1]) {
      if (baris[i] && miripNama(baris[i])) return rapikanNama(baris[i]);
    }
  }
  return null;
}

/** Apakah teks rapat memuat kata target, dengan toleransi salah baca sejumlah `batas` huruf. */
function memuatMirip(r: string, target: string, batas: number): boolean {
  if (r.includes(target)) return true;
  if (batas === 0) return false;
  for (let panjang = target.length - 1; panjang <= target.length + 1; panjang++) {
    for (let i = 0; i + panjang <= r.length; i++) {
      if (jarak(r.slice(i, i + panjang), target) <= batas) return true;
    }
  }
  return false;
}

function kelaminDari(r: string, batas: number, label: boolean): JenisKelaminKartu | null {
  // PEREMPUAN dicek dulu: sembilan huruf, lebih sulit tertukar dengan teks lain.
  if (memuatMirip(r, "PEREMPUAN", batas)) return "PEREMPUAN";
  if (memuatMirip(r, "LAKILAKI", batas)) return "LAKI_LAKI";
  // KTP warga negara asing mencetak MALE/FEMALE. Kata sependek ini hanya dipercaya di
  // dekat label; FEMALE dicek dulu karena memuat MALE.
  if (label && r.startsWith("FEMALE")) return "PEREMPUAN";
  if (label && r.startsWith("MALE")) return "LAKI_LAKI";
  return null;
}

/**
 * Jenis kelamin dari KTP: isi setelah label "Jenis Kelamin", sebelum "Gol. Darah".
 * Isinya kadang terbaca di baris berikutnya. Tanpa label, hanya kata yang terbaca utuh dipakai.
 */
function ambilJenisKelamin(baris: string[]): JenisKelaminKartu | null {
  for (let i = 0; i < baris.length; i++) {
    const r = rapat(baris[i]);
    const iLabel = r.indexOf("KELAM");
    if (iLabel < 0) continue;
    const isi = r.slice(iLabel).replace(/^KELAM[I1L]?N?/, "").split("GOL")[0];
    const dariBaris = kelaminDari(isi, 2, true);
    if (dariBaris) return dariBaris;
    const berikut = baris[i + 1];
    if (berikut) {
      const dariBerikut = kelaminDari(rapat(berikut).split("GOL")[0], 2, true);
      if (dariBerikut) return dariBerikut;
    }
  }
  return kelaminDari(rapat(baris.join(" ")), 0, false);
}

export function kenaliKartu(teks: string): { jenis: JenisKartu | null; kampus: string | null } {
  const baris = barisTeks(teks);
  const semua = rapat(teks);

  const judulKtp = semua.includes("TANDAPENDUDUK") || semua.includes("KARTUTANDAPEN");
  const adaNik = baris.some(barisNik);
  const jumlahLabel = LABEL_KTP.filter((l) => semua.includes(l)).length;
  if (judulKtp || (semua.includes("PROVIN") && adaNik) || (adaNik && jumlahLabel >= 2) || jumlahLabel >= 4) {
    return { jenis: "KTP", kampus: null };
  }

  const barisKampus = baris.find((b) => KATA_KAMPUS.some((k) => rapat(b).includes(k)));
  if (barisKampus) {
    const kampus = barisKampus.replace(/[^A-Z0-9 .,'&-]/g, " ").replace(/\s+/g, " ").trim();
    return { jenis: "KTM", kampus: kampus || null };
  }

  return { jenis: null, kampus: null };
}

export function bacaKartu(teks: string): HasilBacaKartu {
  const { jenis, kampus } = kenaliKartu(teks);
  const baris = barisTeks(teks);
  const nama = jenis === "KTM" ? ambilNamaKtm(baris) : jenis === "KTP" ? ambilNamaKtp(baris) : ambilNamaDariLabel(baris);
  return { jenis, nama, jenisKelamin: ambilJenisKelamin(baris), kampus };
}
