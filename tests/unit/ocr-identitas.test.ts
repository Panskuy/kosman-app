import { describe, expect, it } from "vitest";

import { bacaKartu, kenaliKartu, rapikanNama } from "@/features/penghuni/ocr-identitas";

// Teks contoh meniru keluaran OCR (huruf salah baca, titik dua hilang, sampah di tepi).
// Semua nama dan nomor fiktif.
const KTP_RAPI = `PROVINSI JAWA TIMUR
KABUPATEN SIDOARJO
NIK : 3515012304990001
Nama : BUDI SANTOSO
Tempat/Tgl Lahir : SIDOARJO, 23-04-1999
Jenis Kelamin : LAKI-LAKI Gol. Darah : O
Alamat : JL. MAWAR NO. 5`;

const KTP_BERISIK = `PROVINS| JAWA TENGAH
KOTA SEMARANG
NIK  3374015506000002
Narna ; SITI NUR AINI  |
Tempat/Tgl Lahir: SEMARANG, 15-06-2000`;

const KTP_TANPA_LABEL = `KARTU TANDA PENDUDUK
NIK 3374015506000002
DEWI LESTARI
Tempat/Tgl Lahir SEMARANG`;

const KTM_LABEL = `KARTU TANDA MAHASISWA
UNIVERSITAS CONTOH NUSANTARA
Nama Mahasiswa : Rizki Pratama
NIM : 2101234567
Fakultas Teknik`;

const KTM_TANPA_LABEL = `POLITEKNIK NEGERI CONTOH
ANDI WIJAYA
NIM 3.34.21.0.05
Program Studi Teknik Informatika`;

describe("kenaliKartu", () => {
  it("KTP dari tulisan KARTU TANDA PENDUDUK", () => {
    expect(kenaliKartu("REPUBLIK INDONESIA\nKARTU TANDA PENDUDUK").jenis).toBe("KTP");
  });

  it("KTP elektronik tanpa judul: PROVINSI + NIK", () => {
    expect(kenaliKartu(KTP_RAPI).jenis).toBe("KTP");
    expect(kenaliKartu(KTP_BERISIK).jenis).toBe("KTP");
  });

  it.each(["UNIVERSITAS", "INSTITUT", "POLITEKNIK", "SEKOLAH TINGGI", "AKADEMI"])(
    "KTM dari kata %s, dengan nama kampusnya",
    (kata) => {
      const hasil = kenaliKartu(`${kata} CONTOH JAYA\nNama : ANDI`);
      expect(hasil.jenis).toBe("KTM");
      expect(hasil.kampus).toBe(`${kata} CONTOH JAYA`);
    },
  );

  it("kartu lain tidak dikenali", () => {
    expect(kenaliKartu("SURAT IZIN MENGEMUDI\nNama : ANDI").jenis).toBeNull();
    expect(kenaliKartu("").jenis).toBeNull();
  });
});

describe("bacaKartu", () => {
  it("nama KTP dari baris Nama", () => {
    expect(bacaKartu(KTP_RAPI)).toEqual({ jenis: "KTP", nama: "Budi Santoso", jenisKelamin: "LAKI_LAKI", kampus: null });
  });

  it("label Nama yang salah baca dan sampah di ujung baris", () => {
    expect(bacaKartu(KTP_BERISIK).nama).toBe("Siti Nur Aini");
  });

  it("label Nama tidak terbaca: ambil baris di bawah NIK", () => {
    expect(bacaKartu(KTP_TANPA_LABEL).nama).toBe("Dewi Lestari");
  });

  it("nama KTM dari label Nama Mahasiswa", () => {
    expect(bacaKartu(KTM_LABEL)).toEqual({
      jenis: "KTM",
      nama: "Rizki Pratama",
      jenisKelamin: null,
      kampus: "UNIVERSITAS CONTOH NUSANTARA",
    });
  });

  it("nama KTM tanpa label: baris di atas NIM", () => {
    expect(bacaKartu(KTM_TANPA_LABEL).nama).toBe("Andi Wijaya");
  });

  it("nama orang yang mirip kata NAMA tidak dikira label", () => {
    expect(bacaKartu("UNIVERSITAS CONTOH\nNANA SURYANA\nNIM 123456").nama).toBe("Nana Suryana");
  });

  it("nama tidak ditemukan: null, bukan tebakan", () => {
    expect(bacaKartu("UNIVERSITAS CONTOH\nFAKULTAS HUKUM").nama).toBeNull();
  });
});

// Pola gangguan dari foto KTP asli berlatar biru bermotif (nama dan nomor diganti fiktif).
describe("bacaKartu: hasil OCR foto KTP asli", () => {
  it("sampah di depan label, kutip sebagai pemisah, '!' untuk huruf I", () => {
    const teks = `aa dad
r PROVINSI JAWA BARAT
KABUPATEN CIANJUR
j . NIK : 3003012 503770015
1 Nama “ SUTAR!I WIDODO 8 |
Tampat/Tgi Lahir FUJIAN, 25-03-1977 0 |
Jaena kelam MALE Gol. Darah`;
    expect(bacaKartu(teks)).toEqual({ jenis: "KTP", nama: "Sutari Widodo", jenisKelamin: "LAKI_LAKI", kampus: null });
  });

  it("label terbaca dengan kutip lurus", () => {
    const teks = `PROVINSI JAWA BARAT\nNIK : 30030125037 ?70015\nNama "SUTAR!I WIDODO\nTempai/Tgi Lahu FUJIAN`;
    expect(bacaKartu(teks).nama).toBe("Sutari Widodo");
  });

  it("label Nama hilang: baris di bawah NIK, NIK ada huruf salah baca", () => {
    const teks = `PROVINSI JAWA BARAT\nKABUPATEN CIANJUR\nNIK\n-\n3c0301250377?70015\nSUTAR! WIDODO\nTempai/Tgi Lahu`;
    expect(bacaKartu(teks)).toEqual({ jenis: "KTP", nama: "Sutari Widodo", jenisKelamin: null, kampus: null });
  });

  it("baris nama rusak total: KTP tetap dikenali, nama null", () => {
    const teks = `1 PROVINSIAWABARAT\nKABUPATENGANUA\nNIK — : 32030125037?0013\n4 — EA Te 8!\nTempauigilane FUMAN`;
    expect(bacaKartu(teks)).toEqual({ jenis: "KTP", nama: null, jenisKelamin: null, kampus: null });
  });
});

describe("bacaKartu: jenis kelamin", () => {
  const ktp = (baris: string) => `PROVINSI JAWA TENGAH\nNIK : 3374015506000002\nNama : DEWI LESTARI\n${baris}\nAlamat : JL. MELATI`;

  it.each([
    ["Jenis Kelamin : PEREMPUAN Gol. Darah : A", "PEREMPUAN"],
    ["Jenis kelamin  PEREMPUA N  Gol Darah", "PEREMPUAN"],
    ["Jenis Kelamin : PERFMPUAM", "PEREMPUAN"],
    ["Jenis Kelamin : LAKI-LAKI Gol. Darah : -", "LAKI_LAKI"],
    ["Jenis Kelamin : LAKI LAK1", "LAKI_LAKI"],
    ["Jenls Kelamln : LAKHLAKI", "LAKI_LAKI"],
    ["Jenis Kelamin : FEMALE Gol. Darah", "PEREMPUAN"],
  ])("baris %j", (baris, hasil) => {
    expect(bacaKartu(ktp(baris)).jenisKelamin).toBe(hasil);
  });

  it("isi terbaca di baris setelah label", () => {
    expect(bacaKartu(ktp("Jenis Kelamin\nPEREMPUAN")).jenisKelamin).toBe("PEREMPUAN");
  });

  it("label hilang: hanya kata yang terbaca utuh dipakai", () => {
    expect(bacaKartu(ktp("PEREMPUAN Gol. Darah O")).jenisKelamin).toBe("PEREMPUAN");
    expect(bacaKartu(ktp("PERFMPUAM Gol. Darah O")).jenisKelamin).toBeNull();
  });

  it("isi label tidak terbaca: null, bukan tebakan", () => {
    expect(bacaKartu(ktp("Jenis Kelamin : 8 ;- Gol. Darah")).jenisKelamin).toBeNull();
  });

  it("KTM tanpa jenis kelamin: null", () => {
    expect(bacaKartu(KTM_LABEL).jenisKelamin).toBeNull();
  });
});

describe("rapikanNama", () => {
  it("inisial depan dipertahankan, potongan satu huruf di ujung dibuang", () => {
    expect(rapikanNama("M. RIZKI FAUZAN I")).toBe("M. Rizki Fauzan");
  });

  it("apostrof dan tanda hubung", () => {
    expect(rapikanNama("MA'RUF AL-AMIN")).toBe("Ma'ruf Al-Amin");
  });

  it("terlalu pendek atau hanya simbol: null", () => {
    expect(rapikanNama("|| 1 :")).toBeNull();
    expect(rapikanNama("AB")).toBeNull();
  });
});
