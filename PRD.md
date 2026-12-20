# PRD: KOSMAN (Sistem Manajemen Kos-Kosan) Zanjabila Kos

| Item | Isi |
|---|---|
| Dokumen | Product Requirements Document (PRD) |
| Produk | KOSMAN, sistem informasi berbasis web |
| Klien / lokasi | Zanjabila Kos |
| Sponsor | Pemilik Zanjabila Kos |
| Project Manager | Dzaky Fissalam Sofyan |
| Sumber tunggal | `Project_Charter_Kel3_upd_AND.docx` (Laporan Project Charter Kelompok 3, Teknik Informatika UNESA, 2026) |
| Status charter | Draft (menunggu persetujuan sponsor), dibuat 23 September 2026 |
| Periode proyek | 29 September sampai 29 Desember 2026 (13 minggu) |

Cara membaca dokumen ini:

- Setiap kebutuhan diberi rujukan ke bagian charter, contohnya `[T4]` untuk Tabel 4 dan `[§4.6]` untuk subbab 4.6.
- Charter memakai nomor Tabel 15 sampai 17 dua kali. Di PRD ini, `T15 no. x` dan `T16 no. x` merujuk ke tabel dependency di bab 10 (mandatory dan discretionary), bukan ke tabel estimasi di bab 12.
- Kriteria penerimaan (acceptance criteria) disalin dari Tabel 5 charter tanpa diubah maknanya.
- Hal yang **tidak diatur charter** tidak dikarang. Semuanya dikumpulkan di [§15 Hal yang Belum Diatur Charter](#15-hal-yang-belum-diatur-charter) dan wajib dikonfirmasi ke pemilik kos (lewat BA/PM) sebelum modul terkait dikerjakan.
- Perubahan dari charter yang diputuskan tim selama pengembangan dicatat sebagai change request di [§19](#19-pengendalian-perubahan). Teks asal charter tetap ditampilkan, dengan catatan perubahan di bawahnya. Perubahan terbesar: **booking kamar lewat WhatsApp, tanpa DP (CR-01, menunggu persetujuan sponsor)**.
- Rincian teknis per task ada di [TASKS.md](TASKS.md). Aturan penulisan kode ada di [docs/ATURAN-KODE.md](docs/ATURAN-KODE.md).

---

## Daftar Isi

1. [Ringkasan Produk](#1-ringkasan-produk)
2. [Latar Belakang dan Masalah](#2-latar-belakang-dan-masalah)
3. [Tujuan Produk](#3-tujuan-produk)
4. [Pengguna dan Stakeholder](#4-pengguna-dan-stakeholder)
5. [Peran dan Hak Akses](#5-peran-dan-hak-akses)
6. [Ruang Lingkup Produk](#6-ruang-lingkup-produk)
7. [Kebutuhan Fungsional per Modul](#7-kebutuhan-fungsional-per-modul)
8. [Alur Utama](#8-alur-utama)
9. [Aturan Bisnis](#9-aturan-bisnis)
10. [Data Utama](#10-data-utama)
11. [Kebutuhan Non-Fungsional dan Batasan](#11-kebutuhan-non-fungsional-dan-batasan)
12. [Di Luar Scope](#12-di-luar-scope)
13. [Asumsi](#13-asumsi)
14. [Rilis, Milestone, dan Pengujian](#14-rilis-milestone-dan-pengujian)
15. [Hal yang Belum Diatur Charter](#15-hal-yang-belum-diatur-charter)
16. [Risiko](#16-risiko)
17. [Kriteria Keberhasilan](#17-kriteria-keberhasilan)
18. [Deliverable Proyek](#18-deliverable-proyek)
19. [Pengendalian Perubahan](#19-pengendalian-perubahan) (termasuk daftar change request)
20. [Matriks Keterlacakan](#20-matriks-keterlacakan)
21. [Catatan Ketidakkonsistenan di Charter](#21-catatan-ketidakkonsistenan-di-charter)
22. [Glosarium](#22-glosarium)

---

## 1. Ringkasan Produk

KOSMAN adalah sistem informasi berbasis web untuk pengelola Zanjabila Kos. Sistem ini menyatukan dalam satu tempat [§4.1]:

- pengelolaan kamar, termasuk dashboard kamar,
- booking kamar (setelah CR-01: lewat WhatsApp, lihat [§7 modul 3.3](#33-modul-booking-dan-persetujuan)),
- data penghuni,
- pembayaran bulanan,
- pencatatan pemasukan dan pengeluaran,
- komplain fasilitas dan komplain umum,
- pengumuman,
- laporan keuangan bulanan.

KOSMAN menggantikan pencatatan manual lewat WhatsApp dan Excel yang selama ini dipakai [§2.1, §2.2].

---

## 2. Latar Belakang dan Masalah

Pengelolaan Zanjabila Kos saat ini masih manual lewat WhatsApp dan Excel [§2.1]. Akibatnya pemilik kesulitan:

1. memantau kamar mana yang kosong dan mana yang terisi,
2. mengingat penghuni yang belum membayar,
3. mencari kembali bukti transfer yang terselip di percakapan WhatsApp.

Charter juga mencatat empat risiko operasional harian yang menjadi alasan sistem ini dibangun [T12]:

| Risiko operasional | Dampak | Cara KOSMAN menanganinya |
|---|---|---|
| Status kamar tidak diperbarui | Informasi ketersediaan kamar tidak sesuai | Status kamar diperbarui melalui sistem |
| Bukti pembayaran sulit ditemukan | Pengecekan pembayaran terganggu | Bukti pembayaran disimpan melalui sistem |
| Penghuni terlambat membayar | Terjadi tunggakan | Sistem memberi pengingat H-3 sebelum jatuh tempo |
| Laporan fasilitas tidak tercatat dengan baik | Penanganan kerusakan terlambat | Laporan kerusakan dicatat beserta foto dan status penanganan |

---

## 3. Tujuan Produk

Sembilan tujuan dari charter [§2.3]:

| Kode | Tujuan | Modul yang menjawab |
|---|---|---|
| G1 | Memudahkan pemilik memantau status ketersediaan kamar | 3.2 Kamar, 3.10 Dashboard |
| G2 | Menyediakan dashboard kamar yang merangkum status hunian, detail penghuni, status pembayaran, dan komplain pada setiap kamar | 3.10 Dashboard |
| G3 | Memudahkan proses booking dan persetujuan kamar | 3.3 Booking (setelah CR-01: tombol WhatsApp dari halaman kamar, status Terbooking diubah pengelola) |
| G4 | Membantu pengelolaan data penghuni | 3.4 Penghuni |
| G5 | Membantu pencatatan dan pemantauan pembayaran bulanan | 3.5 Pembayaran |
| G6 | Membantu pengelolaan laporan kerusakan fasilitas | 3.6 Komplain |
| G7 | Memudahkan penyampaian pengumuman atau informasi kepada penghuni | 3.7 Pengumuman |
| G8 | Membantu pencatatan pemasukan dan pengeluaran kos | 3.8 Pemasukan dan Pengeluaran |
| G9 | Menyediakan laporan keuangan bulanan yang memuat pemasukan dan pengeluaran | 3.9 Laporan Keuangan |

---

## 4. Pengguna dan Stakeholder

### 4.1 Stakeholder [T2]

| Pihak | Peran | Kepentingan |
|---|---|---|
| Pemilik Zanjabila Kos | Sponsor, approver, dan admin sistem 1 | Menyetujui scope dan keputusan proyek; memantau kamar, pembayaran, dan laporan keuangan |
| Penjaga kos | Admin sistem 2 | Mengoperasikan sistem untuk kebutuhan operasional harian sesuai hak akses |
| Penghuni kos | Pengguna akhir (end user) | Berinteraksi dengan sistem terkait pembayaran dan laporan fasilitas, serta menerima pengingat dan pengumuman |
| Calon penghuni | Calon pengguna (prospective user) | Melihat informasi kos dan melakukan booking (setelah CR-01: menghubungi pengelola lewat WhatsApp dari halaman kamar) |
| Project Manager | Penanggung jawab proyek | Mengelola jadwal, anggaran, risiko, dan koordinasi tim |

### 4.2 Pengguna Sistem

Charter menetapkan **tiga jenis akun**: Pemilik, Penjaga Kos, dan Penghuni [T4, T5 modul 3.1].

Calon penghuni bukan salah satu dari tiga akun itu, tetapi tetap harus bisa:

- melihat informasi kos,
- memilih kamar,
- booking dan mengunggah bukti DP [T2, T4].

Cara calon penghuni mengakses sistem (tanpa login atau dengan registrasi) **belum diatur charter**, lihat [Q1](#15-hal-yang-belum-diatur-charter).

> **Perubahan CR-01 (keputusan tim 10 Des 2026, menunggu persetujuan sponsor).** Calon penghuni tidak memakai akun dan tidak mengunggah apa pun. Ia melihat kamar di halaman publik tanpa login, lalu menekan tombol WhatsApp yang membuka chat ke pengelola dengan pesan berisi kamar yang dipilih. Kesepakatan terjadi di WhatsApp. Tidak ada DP. Setelah sepakat, Pemilik mendaftarkan akun dan data penghuni sekaligus di aplikasi.

### 4.3 Tim Proyek [T3]

| Nama | Peran |
|---|---|
| Dzaky Fissalam Sofyan | Project Manager (PM) |
| Fitra Nur Ayuni | UI/UX Designer |
| Jovita Auliya Durotunnashah | Frontend Developer (FE) |
| Pandega Rineksa Ndaru | Backend Developer (BE) |
| Aisyah Ridhalillah Putri | Database (DB) |
| Muhammad Reyhan Andrianto | Business Analyst (BA) |
| Naj'wa Dariel Magdaniah | Tester / QA |

Ejaan nama mengikuti halaman sampul charter. Tabel 3 charter memakai ejaan yang sedikit berbeda, lihat [§21](#21-catatan-ketidakkonsistenan-di-charter).

---

## 5. Peran dan Hak Akses

### 5.1 Hak akses yang disebut eksplisit di charter [T4, T5 modul 3.1 dan 3.10]

| Akun | Hak akses menurut charter |
|---|---|
| **Pemilik** | Akses penuh, termasuk laporan keuangan. Satu-satunya yang dapat melihat foto KTP. Memeriksa dan memverifikasi bukti pembayaran (DP dan bulanan) serta menyetujui booking. Menerima notifikasi booking. |
| **Penjaga Kos** | Mengelola komplain fasilitas, memperbarui status kamar, melihat dashboard kamar tanpa foto KTP, dan dapat melihat status pembayaran. |
| **Penghuni** | Mengunggah bukti pembayaran dan membuat komplain. Menerima pengingat tagihan dan pengumuman [T2]. |
| **Calon penghuni** (bukan akun) | Melihat informasi kos, memilih dan booking kamar, mengunggah bukti DP [T2, T4]. Setelah CR-01: melihat kamar dan booking lewat WhatsApp, tanpa unggah DP. |

### 5.2 Matriks hak akses per fitur

Keterangan:

- ✔ disebut charter.
- ✖ tidak termasuk hak yang disebut charter.
- ? tidak jelas di charter, perlu konfirmasi.

| Fitur | Pemilik | Penjaga Kos | Penghuni | Calon penghuni | Rujukan |
|---|:-:|:-:|:-:|:-:|---|
| Lihat daftar kamar (tipe, harga, fasilitas, foto, status) | ✔ | ✔ | ✔ | ✔ | T4 |
| Kelola data kamar (tipe, harga, fasilitas, foto) | ✔ | ? | ✖ | ✖ | T5 3.2, Q2 |
| Perbarui status kamar | ✔ | ✔ | ✖ | ✖ | T4 |
| Pilih kamar, booking, unggah bukti DP | ✖ | ✖ | ✖ | ✔ | T4 (diganti CR-01) |
| Terima notifikasi booking | ✔ | ✖ | ✖ | ✖ | T4 (diganti CR-01) |
| Verifikasi bukti DP dan setujui booking | ✔ | ✖ | ✖ | ✖ | T4 (diganti CR-01) |
| Booking lewat tombol WhatsApp di halaman kamar | ✖ | ✖ | ✖ | ✔ | CR-01 |
| Ubah status kamar jadi Terbooking setelah sepakat di WhatsApp | ✔ | ✔ | ✖ | ✖ | CR-01, T4 (perbarui status kamar) |
| Daftarkan penghuni (akun dan data hunian sekaligus) | ✔ | ✖ | ✖ | ✖ | CR-01, Q1 |
| Kelola data penghuni | ✔ | ? | ✖ | ✖ | T5 3.4, Q2 |
| Lihat foto KTP | ✔ | ✖ | ✖ | ✖ | T4, T5 3.10 |
| Unggah bukti pembayaran bulanan | ✖ | ✖ | ✔ | ✖ | T4 |
| Verifikasi pembayaran bulanan | ✔ | ✖ | ✖ | ✖ | T4, T5 3.5 |
| Lihat status pembayaran bulan berjalan | ✔ | ✔ | ? | ✖ | T5 3.10, Q9 |
| Lihat riwayat transaksi pembayaran | ✔ | ? | ? | ✖ | T5 3.5, Q2, Q9 |
| Terima pengingat tagihan H-3 | ✖ | ✖ | ✔ | ✖ | T2, T4 |
| Buat komplain per kamar (fasilitas) | ✖ | ✖ | ✔ | ✖ | T4 |
| Buat komplain umum (tiket) | ? | ? | ✔ | ✖ | T4, Q10 |
| Perbarui status komplain | ✔ | ✔ | ✖ | ✖ | T4 |
| Baca komplain umum | ✔ | ✔ | hanya tiket buatannya | ✖ | T4, T5 3.6 |
| Kirim pengumuman | ✔ (admin 1) | ✔ (admin 2) | ✖ | ✖ | T2, T5 3.7 |
| Terima pengumuman | ✖ | ✖ | ✔ | ✖ | T2 |
| Catat pemasukan dan pengeluaran | ✔ | ? | ✖ | ✖ | T4, Q2 |
| Lihat dan unduh laporan keuangan | ✔ | ✖ | ✖ | ✖ | T4 |
| Lihat dashboard kamar | ✔ (lengkap) | ✔ (tanpa foto KTP) | ✖ | ✖ | T4, T5 3.10 |

---

## 6. Ruang Lingkup Produk

### 6.1 Product scope [T4]

Daftar fitur produk menurut charter, disalin sesuai urutan Tabel 4:

1. Daftar kamar: tipe (AC/Non-AC), harga, fasilitas, foto, dan status ketersediaan secara real-time.
2. Dashboard daftar kamar:
   - status (terisi, kosong, atau terbooking), harga, dan fasilitas,
   - detail penghuni bila terisi (foto KTP hanya dapat dilihat pemilik),
   - status pembayaran bulan berjalan,
   - penanda warna pada kamar yang memiliki komplain aktif.
3. Pemilihan dan booking kamar oleh calon penghuni.
4. Unggah bukti pembayaran DP (booking) dan pembayaran bulanan (oleh penghuni).
5. Notifikasi kepada pemilik terkait booking.
6. Pemeriksaan dan verifikasi bukti pembayaran (DP dan bulanan) serta persetujuan booking oleh pemilik.
7. Perubahan status kamar menjadi "Terbooking" setelah booking disetujui.
8. Data penghuni: foto KTP/KTM, nomor HP aktif, dan kontak darurat.
9. Pengingat tagihan otomatis H-3 sebelum jatuh tempo.
10. Pencatatan dan riwayat transaksi pembayaran.
11. Komplain per kamar (laporan kerusakan fasilitas) beserta foto dan status penanganan (diterima, diproses, selesai).
12. Komplain umum (central) untuk masalah area bersama, misalnya selokan tersumbat. Hanya dapat dibaca oleh pemilik, penjaga kos, dan pembuat tiket.
13. Broadcast pengumuman kepada penghuni.
14. Pencatatan pemasukan dan pengeluaran kos per kategori dan nominal (misalnya pemasukan: deposit dan sewa bulanan; pengeluaran: servis AC).
15. Tiga jenis akun:
    - Pemilik: akses penuh, termasuk laporan keuangan.
    - Penjaga Kos: kelola komplain fasilitas, perbarui status kamar, lihat dashboard kamar tanpa foto KTP.
    - Penghuni: unggah bukti pembayaran dan buat komplain.
16. Laporan keuangan bulanan (pemasukan sewa dan deposit, daftar penunggak, riwayat transaksi, dan pengeluaran) yang dapat diunduh dalam format PDF atau Excel.

> **Perubahan CR-01 (menunggu persetujuan sponsor) atas butir 3 sampai 7:**
>
> - Butir 3: booking dilakukan lewat WhatsApp. Halaman kamar memuat tombol WhatsApp dengan pesan berisi nomor, harga, dan tautan kamar.
> - Butir 4: tidak ada DP, jadi tidak ada unggah bukti DP. Unggah bukti pembayaran bulanan oleh penghuni tetap.
> - Butir 5: notifikasi booking diterima pengelola langsung di WhatsApp, bukan di aplikasi.
> - Butir 6: tidak ada verifikasi DP dan tidak ada persetujuan booking di aplikasi. Verifikasi pembayaran bulanan oleh pemilik tetap.
> - Butir 7: status "Terbooking" diubah manual oleh Pemilik atau Penjaga Kos setelah sepakat di WhatsApp, dan otomatis menjadi "Terisi" saat penghuni didaftarkan.

### 6.2 Project scope [T4]

Pekerjaan untuk menghasilkan produk (bukan fitur):

- analisis kebutuhan dari hasil wawancara,
- perancangan arsitektur, basis data, wireframe, dan UI/UX,
- pengembangan dalam dua fase,
- pengujian internal dan UAT bersama pengelola,
- peluncuran (domain, server produksi, backup),
- panduan dan pelatihan pengguna,
- evaluasi pasca implementasi, dokumentasi, dan serah terima,
- manajemen proyek.

---

## 7. Kebutuhan Fungsional per Modul

Sistem informasi KOSMAN (deliverable 3) dirinci menjadi sepuluh modul, 3.1 sampai 3.10 [§4.3]. Penerimaan seluruh modul ditentukan bersama: semua modul berjalan terintegrasi di server produksi dan lulus UAT oleh pengelola [T5 deliverable 3].

Format setiap modul:

- **Kebutuhan**: pernyataan kebutuhan yang diturunkan dari kalimat charter.
- **Kriteria penerimaan**: salinan Tabel 5.
- **WBS**: work package, minggu, dan penanggung jawab dari Tabel 8.

### 3.1 Modul Akun dan Hak Akses

**WBS** 1.3.2 Autentikasi dan Hak Akses · Fase 1 · Minggu 5-7 · BE · RISK 02

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-AKN-01 | Sistem menyediakan fitur login dan pengelolaan akun. | T13 1.3.2.1 |
| FR-AKN-02 | Sistem memiliki tiga jenis akun: Pemilik, Penjaga Kos, dan Penghuni. | T4, T5 |
| FR-AKN-03 | Hak akses tiap jenis akun dibatasi sesuai [§5](#5-peran-dan-hak-akses). | T13 1.3.2.2 |
| FR-AKN-04 | Hak akses Pemilik, Penjaga Kos, dan Penghuni diverifikasi sebelum modul fase 2 dibangun. | T13 1.3.2.3, T15 no. 2 |

**Kriteria penerimaan [T5]:** tersedia akun Pemilik (akses penuh termasuk laporan keuangan), akun Penjaga Kos (mengelola komplain fasilitas, memperbarui status kamar, dan melihat dashboard kamar tanpa foto KTP), dan akun Penghuni (mengunggah bukti pembayaran dan membuat komplain).

### 3.2 Modul Pengelolaan Kamar

**WBS** 1.3.3 Modul Data Kamar · Fase 1 · Minggu 5-7 · BE dan FE · RISK 01

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-KMR-01 | Data kamar dapat dikelola: tipe (AC/Non-AC), harga, fasilitas, dan foto. | T4, T5 |
| FR-KMR-02 | Setiap kamar memiliki status ketersediaan: terisi, kosong, atau terbooking. | T5 |
| FR-KMR-03 | Daftar kamar menampilkan tipe, harga, fasilitas, foto, dan status ketersediaan secara real-time. | T4 |
| FR-KMR-04 | Penjaga Kos dapat memperbarui status kamar. | T4 |
| FR-KMR-05 | Perubahan status kamar tidak menimbulkan bentrok data. | T5 |

**Kriteria penerimaan [T5]:** data kamar (tipe, harga, fasilitas, foto) dan status ketersediaan (terisi, kosong, terbooking) dapat dikelola; perubahan status tidak menimbulkan bentrok data.

### 3.3 Modul Booking dan Persetujuan

**WBS** 1.4.1 · Fase 2 · Minggu 6-9 · BE dan FE · RISK 04

Charter memakai modul ini sebagai contoh estimasi PERT: durasi harapan 5,33 hari kerja, simpangan baku 1 hari. Artinya modul ini punya ketidakpastian teknis yang perlu dipantau [§12.3].

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-BKG-01 | Calon penghuni dapat memilih kamar dan melakukan booking. | T4, T5 |
| FR-BKG-02 | Calon penghuni mengunggah bukti pembayaran DP saat booking. | T4, T5 |
| FR-BKG-03 | Pemilik menerima notifikasi terkait booking. | T4, T5 |
| FR-BKG-04 | Pemilik memeriksa dan memverifikasi bukti DP, lalu menyetujui booking. | T4 |
| FR-BKG-05 | Status kamar otomatis berubah menjadi "Terbooking" setelah pemilik menyetujui booking. | T4, T5 |

**Kriteria penerimaan [T5]:** calon penghuni dapat memilih dan booking kamar serta mengunggah bukti DP; pemilik menerima notifikasi; status kamar otomatis berubah menjadi "Terbooking" setelah pemilik menyetujui.

Belum diatur charter: akun calon penghuni (Q1), penolakan booking (Q4), nominal DP (Q5), dan kanal notifikasi ke pemilik (Q8).

#### Perubahan CR-01: booking lewat WhatsApp (keputusan tim 10 Des 2026, menunggu persetujuan sponsor)

FR-BKG-01 sampai 05 di atas diganti dengan kebutuhan berikut. Q1, Q4, Q5 (bagian DP), dan Q8 terjawab atau tidak berlaku lagi.

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-BKG-W1 | Halaman detail kamar menampilkan tombol WhatsApp ke nomor pengelola. Untuk kamar Kosong tombolnya "Pesan lewat WhatsApp"; untuk kamar lain "Tanya ketersediaan lewat WhatsApp". | CR-01 |
| FR-BKG-W2 | Pesan WhatsApp terisi otomatis: nomor kamar, harga, ukuran, tautan halaman kamar, serta isian nama dan rencana tanggal mulai tinggal. | CR-01 |
| FR-BKG-W3 | Tidak ada DP. Calon penghuni tidak mengunggah bukti apa pun dan tidak memakai akun. | CR-01 |
| FR-BKG-W4 | Setelah sepakat, Pemilik atau Penjaga Kos dapat mengubah status kamar menjadi "Terbooking" sampai penghuni masuk. | CR-01, FR-KMR-04 |
| FR-BKG-W5 | Pemilik mendaftarkan penghuni dalam satu langkah: akun login dan data hunian (kamar, tanggal masuk, nomor HP, identitas, kontak darurat) wajib lengkap. Status kamar otomatis menjadi "Terisi". | CR-01, Q1, Q3 |

**Kriteria penerimaan pengganti (usulan, ikut disetujui bersama CR-01):** calon penghuni dapat memilih kamar dan menghubungi pengelola lewat WhatsApp dengan pesan berisi kamar yang dipilih; pengelola dapat menandai kamar "Terbooking"; kamar otomatis "Terisi" saat penghuni didaftarkan.

Nomor WhatsApp pengelola diatur lewat variabel lingkungan `WA_PENGELOLA`. Jika kosong, tombol tidak tampil.

### 3.4 Modul Data Penghuni

**WBS** 1.3.4 · Fase 1 · Minggu 5-7 · BE dan FE · RISK 01

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-PNG-01 | Data penghuni tersimpan dan dapat dikelola: foto KTP/KTM, nomor HP aktif, dan kontak darurat. | T4, T5 |
| FR-PNG-02 | Foto KTP hanya dapat dilihat Pemilik. | T4, T5 3.10 |

**Kriteria penerimaan [T5]:** foto KTP/KTM, nomor HP aktif, dan kontak darurat penghuni tersimpan dan dapat dikelola.

Belum diatur charter: hak Penjaga Kos atas data penghuni (Q2) dan transisi kamar dari Terbooking ke Terisi (Q3). Setelah CR-01, penghuni didaftarkan Pemilik beserta akun loginnya dalam satu langkah, dan kamar otomatis menjadi Terisi (FR-BKG-W5).

**Aturan hunian & pasangan sekamar (keputusan tim, menunggu persetujuan sponsor bersama CR-02):** satu kamar boleh diisi dua orang hanya jika suami-istri (selain itu satu orang per kamar). Jika tinggal bersama pasangan, pengelola mencatat nama, nomor HP, jenis kelamin, dan foto KTP pasangan (hanya dapat dilihat Pemilik). Pasangan tidak memiliki akun sendiri; tagihan, komplain, dan pengumuman tetap melalui akun penghuni utama.

### 3.5 Modul Pembayaran dan Riwayat Transaksi

**WBS**

- 1.4.2 Pembayaran dan Riwayat Transaksi · Fase 2 · Minggu 6-9 · BE dan FE · RISK 04
- 1.4.3 Notifikasi dan Pengingat Tagihan · Fase 2 · Minggu 6-9 · BE · RISK 04

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-BYR-01 | Pembayaran bulanan penghuni tercatat. | T5 |
| FR-BYR-02 | Penghuni mengunggah bukti pembayaran bulanan. | T4, T5 |
| FR-BYR-03 | Pemilik memeriksa dan memverifikasi bukti pembayaran bulanan. | T4, T5 |
| FR-BYR-04 | Status pembayaran bulan berjalan (sudah atau belum bayar) dapat dilihat. | T5 |
| FR-BYR-05 | Status pembayaran menjadi lunas setelah bukti pembayaran diverifikasi pemilik. | T5 3.10 |
| FR-BYR-06 | Riwayat transaksi pembayaran dapat dilihat. | T4, T5 |
| FR-BYR-07 | Pengingat tagihan terkirim otomatis H-3 sebelum jatuh tempo. | T4, T5 |
| FR-BYR-08 | Pengingat memakai kanal tidak berbayar, misalnya email atau WhatsApp manual/link. | §4.6, T8 1.4.3 |

**Kriteria penerimaan [T5]:** pembayaran bulanan dan bukti pembayaran yang diunggah penghuni tercatat dan dapat diverifikasi pemilik; status pembayaran bulan berjalan (sudah atau belum bayar) dapat dilihat; riwayat transaksi dapat dilihat; pengingat tagihan terkirim otomatis H-3 sebelum jatuh tempo.

Belum diatur charter:

- tanggal jatuh tempo (Q6),
- siapa yang boleh melihat riwayat (Q2, Q9),
- penolakan bukti bayar (Q11),
- hubungan pembayaran terverifikasi dengan catatan pemasukan (Q12).

### 3.6 Modul Komplain (Fasilitas dan Umum)

**WBS** 1.4.4 · Fase 2 · Minggu 6-9 · BE dan FE · RISK 04

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-KML-01 | Penghuni dapat membuat komplain per kamar (laporan kerusakan fasilitas) beserta foto. | T4, T5 |
| FR-KML-02 | Status penanganan komplain dapat diperbarui: diterima, diproses, selesai. | T4, T5 |
| FR-KML-03 | Penjaga Kos dapat mengelola komplain fasilitas. | T4 |
| FR-KML-04 | Komplain umum (central) untuk masalah area bersama dibuat sebagai tiket. Contoh charter: selokan tersumbat. | T4, T5 |
| FR-KML-05 | Komplain umum hanya dapat dibaca oleh pemilik, penjaga kos, dan pembuat tiket. | T4, T5 |
| FR-KML-06 | Kamar dengan komplain aktif ditandai warna berbeda di dashboard kamar (lihat 3.10). | T4, T5 3.10 |

**Kriteria penerimaan [T5]:** komplain per kamar dapat dicatat beserta foto dan status penanganan dapat diperbarui (diterima, diproses, selesai). Komplain umum (misalnya selokan tersumbat) dapat dibuat sebagai tiket dan hanya dapat dibaca oleh pemilik, penjaga kos, dan pembuat tiket.

Belum diatur charter: siapa saja yang boleh membuat komplain umum (Q10), dan apakah komplain umum juga memakai status penanganan dan foto (Q13).

### 3.7 Modul Broadcast Pengumuman

**WBS** 1.4.5 · Fase 2 · Minggu 6-9 · BE dan FE · RISK 04

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-PGM-01 | Admin (Pemilik sebagai admin 1, Penjaga Kos sebagai admin 2) dapat menulis dan menyampaikan pengumuman kepada penghuni. | T2, T5 |
| FR-PGM-02 | Penghuni menerima pengumuman. | T2, T13 1.4.5.2 |

**Kriteria penerimaan [T5]:** admin dapat menyampaikan pengumuman kepada penghuni.

Belum diatur charter: kanal penyampaian pengumuman, di dalam aplikasi saja atau juga lewat kanal lain (Q14).

### 3.8 Modul Pencatatan Pemasukan dan Pengeluaran

**WBS** 1.4.6 · Fase 2 · Minggu 6-9 · BE dan DB · RISK 04 · **jalur kritis**

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-KEU-01 | Pemasukan dapat dicatat dengan kategori dan nominal. Contoh charter: deposit, sewa bulanan. | T4, T5 |
| FR-KEU-02 | Pengeluaran dapat dicatat dengan kategori dan nominal. Contoh charter: servis AC. | T4, T5 |
| FR-KEU-03 | Catatan pemasukan dan pengeluaran menjadi bagian dari laporan keuangan bulanan. | T5 |
| FR-KEU-04 | Daftar kategori pemasukan dan pengeluaran ditetapkan bersama pemilik. | §4.6 |

**Kriteria penerimaan [T5]:** pemasukan (misalnya deposit, sewa bulanan) dan pengeluaran (misalnya servis AC) dapat dicatat dengan kategori dan nominal, serta menjadi bagian dari laporan keuangan bulanan.

Batas scope: sistem hanya mencatat pemasukan dan pengeluaran bulanan, tanpa neraca, pajak, atau laba-rugi formal [§4.4]. Belum diatur charter: daftar kategori (Q7) dan siapa yang boleh mencatat (Q2).

### 3.9 Modul Laporan Keuangan

**WBS** 1.4.7 · Fase 2 · Minggu 6-9 · BE dan DB · RISK 02, RISK 04 · **jalur kritis**

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-LAP-01 | Sistem menyusun laporan keuangan bulanan. | T4, T5 |
| FR-LAP-02 | Laporan memuat total pemasukan (sewa, deposit, dan pemasukan lain). | T5 |
| FR-LAP-03 | Laporan memuat daftar penunggak. | T4, T5 |
| FR-LAP-04 | Laporan memuat riwayat transaksi. | T4, T5 |
| FR-LAP-05 | Laporan memuat pengeluaran per kategori. | T5 |
| FR-LAP-06 | Laporan dapat diunduh dalam format PDF atau Excel. | T4, T5 |
| FR-LAP-07 | Laporan keuangan hanya untuk Pemilik. | T4 |

**Kriteria penerimaan [T5]:** laporan bulanan memuat total pemasukan (sewa, deposit, dan pemasukan lain), daftar penunggak, riwayat transaksi, dan pengeluaran per kategori, serta dapat diunduh dalam format PDF atau Excel.

Belum diatur charter: format laporan, yang menurut asumsi charter ditetapkan bersama pemilik (Q7).

### 3.10 Modul Dashboard Kamar

**WBS** 1.4.8 · Fase 2 · Minggu 7-9 · BE dan FE · RISK 02, RISK 04

| ID | Kebutuhan | Rujukan |
|---|---|---|
| FR-DSB-01 | Dashboard menampilkan seluruh kamar beserta status (terisi, kosong, terbooking), harga, dan fasilitas. | T4, T5 |
| FR-DSB-02 | Untuk kamar terisi, dashboard menampilkan detail penghuni. | T4, T5 |
| FR-DSB-03 | Dashboard menampilkan status pembayaran bulan berjalan setiap kamar. | T4, T5 |
| FR-DSB-04 | Foto KTP hanya dapat dilihat Pemilik; Penjaga Kos melihat dashboard tanpa foto KTP. | T4, T5 |
| FR-DSB-05 | Penjaga Kos dapat melihat status pembayaran di dashboard. | T5 |
| FR-DSB-06 | Kamar dengan komplain aktif tampil dengan penanda warna berbeda. | T4, T5 |
| FR-DSB-07 | Status pembayaran di dashboard menjadi lunas setelah bukti pembayaran diverifikasi pemilik. | T5 |

**Kriteria penerimaan [T5]:** dashboard menampilkan seluruh kamar beserta status (terisi, kosong, terbooking), harga, fasilitas, detail penghuni bila terisi, dan status pembayaran bulan berjalan; foto KTP hanya dapat dilihat pemilik, sedangkan penjaga kos dapat melihat status pembayaran; kamar dengan komplain aktif tampil dengan penanda warna berbeda; status pembayaran menjadi lunas setelah bukti pembayaran diverifikasi pemilik.

Ketergantungan: dashboard membutuhkan data dari modul kamar (1.3.3), pembayaran (1.4.2), dan komplain (1.4.4) [T15 no. 6].

---

## 8. Alur Utama

Alur di bawah hanya memuat langkah yang disebut charter. Langkah yang belum diatur ditandai dengan nomor pertanyaannya.

### 8.1 Booking kamar

Alur menurut charter:

1. Calon penghuni melihat daftar kamar (tipe, harga, fasilitas, foto, status real-time).
2. Calon penghuni memilih kamar dan melakukan booking. Cara akses calon penghuni (login atau tidak) belum diatur, lihat Q1.
3. Calon penghuni mengunggah bukti pembayaran DP. Nominal DP belum diatur, lihat Q5.
4. Pemilik menerima notifikasi booking. Kanal notifikasi belum diatur, lihat Q8.
5. Pemilik memeriksa dan memverifikasi bukti DP, lalu menyetujui booking.
6. Status kamar otomatis menjadi "Terbooking".
7. Jika booking ditolak: belum diatur, lihat Q4.
8. Kamar berubah dari Terbooking menjadi Terisi: belum diatur, lihat Q3.

Alur setelah CR-01 (lewat WhatsApp, tanpa DP; menunggu persetujuan sponsor):

1. Calon penghuni melihat daftar kamar tanpa login (tipe, harga, fasilitas, foto, status real-time).
2. Di halaman detail kamar, calon penghuni menekan "Pesan lewat WhatsApp". WhatsApp terbuka dengan pesan berisi kamar yang dipilih.
3. Calon penghuni dan pengelola bersepakat di WhatsApp (jadwal masuk, survei, dan sebagainya). Tidak ada DP.
4. Jika sepakat tetapi penghuni belum masuk, Pemilik atau Penjaga Kos mengubah status kamar menjadi "Terbooking", supaya kamar tidak tampil sebagai kamar kosong.
5. Saat penghuni masuk, Pemilik membuka menu Penghuni, "Daftarkan penghuni", lalu mengisi akun login dan data hunian sekaligus. Status kamar otomatis menjadi "Terisi".
6. Data login ditampilkan sekali dan diteruskan Pemilik ke penghuni (misalnya lewat WhatsApp).
7. Jika tidak jadi: tidak ada data booking di aplikasi. Kamar yang sempat ditandai "Terbooking" dikembalikan ke "Kosong" oleh Pemilik atau Penjaga Kos.

### 8.2 Pembayaran bulanan

1. Sistem mengirim pengingat tagihan otomatis H-3 sebelum jatuh tempo lewat kanal tidak berbayar. Tanggal jatuh tempo belum diatur, lihat Q6.
2. Penghuni mengunggah bukti pembayaran bulanan.
3. Pemilik memeriksa dan memverifikasi bukti pembayaran. Penolakan bukti belum diatur, lihat Q11.
4. Status pembayaran bulan berjalan menjadi lunas.
5. Transaksi masuk ke riwayat transaksi dan tampil di dashboard kamar.
6. Penghuni yang belum membayar muncul di daftar penunggak pada laporan keuangan bulanan.

### 8.3 Komplain per kamar

1. Penghuni membuat komplain untuk kamarnya dan melampirkan foto.
2. Status awal: diterima.
3. Pemilik atau Penjaga Kos memperbarui status menjadi diproses, lalu selesai.
4. Selama komplain belum selesai, kamar tampil dengan penanda warna di dashboard.

### 8.4 Komplain umum

1. Pembuat tiket membuat komplain umum tentang masalah area bersama, misalnya selokan tersumbat. Siapa saja yang boleh membuat tiket belum diatur, lihat Q10.
2. Tiket hanya dapat dibaca Pemilik, Penjaga Kos, dan pembuat tiket.

### 8.5 Pengumuman

1. Pemilik atau Penjaga Kos menulis pengumuman.
2. Penghuni menerima pengumuman.

### 8.6 Keuangan bulanan

1. Pemasukan dan pengeluaran dicatat per kategori dan nominal.
2. Pemilik membuka laporan keuangan bulanan. Isinya: total pemasukan (sewa, deposit, lain), daftar penunggak, riwayat transaksi, dan pengeluaran per kategori.
3. Pemilik mengunduh laporan dalam format PDF atau Excel.

---

## 9. Aturan Bisnis

Aturan yang tertulis di charter:

| ID | Aturan | Rujukan |
|---|---|---|
| BR-01 | Status kamar hanya tiga: terisi, kosong, terbooking. | T4, T5 |
| BR-02 | Tipe kamar: AC atau Non-AC. | T4 |
| BR-03 | Status kamar berubah otomatis menjadi "Terbooking" setelah booking disetujui pemilik. Setelah CR-01: diubah manual oleh Pemilik atau Penjaga Kos setelah sepakat di WhatsApp; otomatis "Terisi" saat penghuni didaftarkan. | T4, T5, CR-01 |
| BR-04 | Perubahan status kamar tidak boleh menimbulkan bentrok data. | T5 3.2 |
| BR-05 | Ketersediaan kamar tampil real-time. | T4 |
| BR-06 | Hanya pemilik yang memverifikasi bukti pembayaran (DP dan bulanan) dan menyetujui booking. Setelah CR-01 tidak ada DP dan persetujuan booking di aplikasi; yang diverifikasi pemilik hanya pembayaran bulanan. | T4, CR-01 |
| BR-07 | Status pembayaran menjadi lunas hanya setelah bukti diverifikasi pemilik. | T5 3.10 |
| BR-08 | Pengingat tagihan otomatis dikirim H-3 sebelum jatuh tempo. | T4, T5 |
| BR-09 | Pengingat memakai kanal tidak berbayar (charter mencontohkan email atau WhatsApp; tim memilih **notifikasi in-app** di beranda penghuni). WhatsApp Business API dan SMS gateway di luar scope. | §4.4, §4.6 |
| BR-10 | Pembayaran tidak lewat payment gateway; pembayaran selalu dibuktikan dengan unggah bukti. | §4.4 |
| BR-11 | Status penanganan komplain: diterima, diproses, selesai. | T4, T5 |
| BR-12 | Komplain per kamar dapat disertai foto. | T4, T5 |
| BR-13 | Komplain umum hanya dapat dibaca pemilik, penjaga kos, dan pembuat tiket. | T4, T5 |
| BR-14 | Kamar dengan komplain aktif ditandai warna berbeda di dashboard. | T4, T5 |
| BR-15 | Foto KTP hanya dapat dilihat pemilik. | T4, T5 |
| BR-16 | Pemasukan dan pengeluaran dicatat per kategori dan nominal. | T4, T5 |
| BR-17 | Kategori pemasukan dan pengeluaran serta format laporan ditetapkan bersama pemilik. | §4.6 |
| BR-18 | Sistem tidak melakukan akuntansi lanjutan (neraca, pajak, laba-rugi formal). | §4.4 |

Catatan penerapan:

- BR-15 harus dibatasi di sisi server, bukan hanya disembunyikan di tampilan. Charter menyebut foto KTP "hanya dapat dilihat pemilik", jadi data itu tidak boleh terkirim ke peran lain sama sekali.
- Charter hanya menyebut **foto KTP** untuk batasan ini, sedangkan data penghuni berisi **foto KTP/KTM**. Dokumen ini memperlakukan foto KTM dengan batasan yang sama, lihat Q15.
- Komplain "aktif" pada BR-14 ditafsirkan sebagai komplain yang belum berstatus selesai. Charter tidak mendefinisikan istilah ini, lihat Q16.

---

## 10. Data Utama

Charter menetapkan ERD yang mencakup kamar, penghuni, booking, pembayaran, komplain, dan transaksi keuangan [T8 1.2.2]. Data minimum yang tersirat dari product scope:

| Data | Atribut yang disebut charter |
|---|---|
| Akun | Jenis akun: Pemilik, Penjaga Kos, Penghuni |
| Kamar | Tipe (AC/Non-AC), harga, ukuran (panjang & lebar), fasilitas, foto, status (terisi, kosong, terbooking) |
| Penghuni | Foto KTP/KTM, nomor HP aktif, kontak darurat; terhubung dengan kamar yang ditempati. Ditambah jenis kelamin dan data pasangan sekamar (nama, nomor HP, jenis kelamin, foto KTP) (CR-02) |
| Booking | Kamar yang dipilih, data calon penghuni, bukti DP, status persetujuan. Setelah CR-01 tidak dipakai: booking terjadi di WhatsApp. Tabel `Booking` di skema dihapus lewat migrasi setelah CR-01 disetujui |
| Pembayaran | Pembayaran bulanan, bukti pembayaran, status (sudah atau belum bayar, lunas setelah verifikasi), jatuh tempo |
| Komplain | Jenis (per kamar atau umum), kamar (untuk komplain per kamar), pembuat, foto, status (diterima, diproses, selesai) |
| Pengumuman | Isi pengumuman dan pengirim (admin) |
| Transaksi keuangan | Jenis (pemasukan atau pengeluaran), kategori, nominal |

Rancangan field lengkap ada di [TASKS.md §3](TASKS.md#3-entitas-data-acuan-erd) dan `prisma/schema.prisma`.

---

## 11. Kebutuhan Non-Fungsional dan Batasan

| ID | Kebutuhan | Rujukan |
|---|---|---|
| NFR-01 | **Platform:** sistem dibangun berbasis web dan diakses lewat browser. Tidak ada aplikasi mobile Android atau iOS. | T6 no. 4, §4.4 |
| NFR-02 | **Akses daring:** sistem berjalan di server produksi dan dapat diakses melalui domain. | T8 1.6.1, 1.6.2 |
| NFR-03 | **Backup:** pencadangan data berkala pada server produksi, dan data dapat dipulihkan. | T8 1.6.3, RISK 05 |
| NFR-04 | **Ketersediaan:** hosting dipilih yang andal untuk mengurangi downtime. | T11 RISK 05 |
| NFR-05 | **Privasi:** foto KTP hanya dapat diakses pemilik. | T4, T5 |
| NFR-06 | **Kerahasiaan komplain umum:** tiket hanya dapat dibaca pemilik, penjaga kos, dan pembuat tiket. | T4, T5 |
| NFR-07 | **Integritas data:** perubahan status kamar tidak menimbulkan bentrok data. | T5 3.2 |
| NFR-08 | **Notifikasi tanpa biaya:** pengingat dan notifikasi memakai kanal tidak berbayar. | §4.6, §4.4 |
| NFR-09 | **Biaya:** total biaya proyek tidak melebihi Rp1.800.000, termasuk dana cadangan. | T6 no. 2, T10 |
| NFR-10 | **Tools:** tools pengembangan dan pengujian memakai versi gratis (Figma, VS Code, GitHub, internal testing). | T6 no. 3 |
| NFR-11 | **Kemudahan pakai:** pengelola mampu mengoperasikan sistem secara mandiri setelah pelatihan. | §4.7, T8 1.6.5 |
| NFR-12 | **Dokumentasi:** tersedia dokumentasi struktur basis data, arsitektur, dan petunjuk konfigurasi. | T5 deliverable 4 |
| NFR-13 | **Migrasi data:** data awal (kamar, penghuni, transaksi) dari WhatsApp dan Excel dapat dimasukkan ke sistem dan divalidasi pengelola. | T8 1.6.6 |

Anggaran infrastruktur [T10]:

| Kategori | Item | Estimasi |
|---|---|---|
| Infrastruktur | Domain 1 tahun | Rp200.000 |
| | Hosting dan database (1 tahun) | Rp1.200.000 |
| | Storage cloud | Rp100.000 |
| Tools dan testing | Figma, VS Code, GitHub, internal testing (free tier) | Rp0 |
| Subtotal biaya dasar | | Rp1.500.000 |
| Dana cadangan | 20% dari biaya dasar | Rp300.000 |
| **Total** | | **Rp1.800.000** |

Charter tidak menetapkan angka kinerja seperti waktu muat halaman atau jumlah pengguna bersamaan, jadi PRD ini juga tidak menetapkannya. Evaluasi kinerja dilakukan terhadap kriteria keberhasilan proyek pada WBS 1.7.1.

---

## 12. Di Luar Scope

Tidak dikerjakan kecuali lewat change request yang disetujui sponsor [§4.4]:

1. Aplikasi mobile (Android atau iOS).
2. Integrasi payment gateway atau pembayaran online otomatis. Pembayaran tetap dibuktikan lewat unggah bukti.
3. Perangkat IoT, misalnya smart lock pintu kamar.
4. Notifikasi otomatis berbayar, misalnya WhatsApp Business API atau SMS gateway.
5. Fitur akuntansi lanjutan (neraca, pajak, laba-rugi formal). Sistem hanya mencatat pemasukan dan pengeluaran bulanan.
6. Integrasi dengan aplikasi atau sistem pihak ketiga yang tidak disebut dalam kebutuhan.
7. Pengelolaan di luar kebutuhan operasional kos yang disepakati dalam wawancara.

---

## 13. Asumsi

Asumsi perencanaan dari charter [§4.6]. Jika salah satu tidak terpenuhi, jadwal, biaya, atau hasil proyek dapat terpengaruh.

1. Pemilik dan penjaga kos menyediakan data awal (kamar, penghuni, transaksi) dari WhatsApp dan Excel sebelum pengembangan dimulai.
2. Pemilik dan penjaga kos bersedia berpartisipasi sesuai jadwal: kick-off, review desain, UAT, dan pelatihan.
3. Notifikasi pengingat memakai kanal tidak berbayar, seperti email atau WhatsApp manual/link.
4. Biaya domain, hosting, dan storage tidak berubah selama proyek.
5. Pengelola memiliki perangkat dan koneksi internet yang memadai.
6. Penghuni dan calon penghuni memiliki perangkat dan akses internet.
7. Seluruh anggota tim tersedia dan berkomitmen selama proyek.
8. Kategori pemasukan dan pengeluaran serta format laporan keuangan ditetapkan bersama pemilik pada tahap analisis kebutuhan.

---

## 14. Rilis, Milestone, dan Pengujian

### 14.1 Fase pengembangan

| Fase | Modul | Minggu | Periode |
|---|---|---|---|
| Fase 1 (M3) | Setup lingkungan dan hosting, 3.1 Akun dan hak akses, 3.2 Kamar, 3.4 Penghuni, unit testing fase 1 | 5-7 | 27 Okt - 16 Nov 2026 |
| Fase 2 (M4) | 3.3 Booking, 3.5 Pembayaran dan pengingat, 3.6 Komplain, 3.7 Pengumuman, 3.8 Pemasukan dan pengeluaran, 3.9 Laporan keuangan, 3.10 Dashboard, integrasi | 6-9 | 3 - 30 Nov 2026 |

Fase 2 dimulai setelah login dan hak akses terverifikasi (1.3.2.3), tanpa menunggu seluruh unit testing fase 1 selesai. Akibatnya M3 dan M4 tumpang tindih pada minggu 6 dan 7 [T16 no. 3].

### 14.2 Milestone [T9, T22]

| Milestone | Penanda selesai | Minggu | Target selesai |
|---|---|---|---|
| M1 Inisiasi dan perencanaan | Charter disetujui sponsor; jadwal dan anggaran disepakati | 1-2 | 12 Okt 2026 |
| M2 Desain sistem | ERD, wireframe, dan mockup UI/UX disetujui pengelola sebelum pengembangan dimulai | 3-4 | 26 Okt 2026 |
| M3 Pengembangan fase 1 | Modul akun, kamar, dan penghuni lulus pengujian; temuan bug ditindaklanjuti | 5-7 | 16 Nov 2026 |
| M4 Pengembangan fase 2 | Seluruh modul terintegrasi dan lulus unit testing | 6-9 | 30 Nov 2026 |
| M5 Pengujian (UAT) | Sistem lulus UAT oleh pengelola; laporan pengujian tersusun | 10 | 7 Des 2026 |
| M6 Peluncuran dan pelatihan | Sistem dapat diakses lewat domain di server produksi; pengelola mampu mengoperasikan sistem secara mandiri | 11-12 | 21 Des 2026 |
| M7 Evaluasi dan serah terima | Seluruh deliverable diterima; serah terima dinyatakan resmi | 12-13 | 29 Des 2026 |

### 14.3 Jalur kritis [§14.3]

Durasi minimum proyek adalah 50 hari kerja. Jalur kritis pada tingkat work package:

1.1.1 → 1.1.2 → 1.1.4 → 1.1.5 → 1.2.3 → 1.2.4 → 1.2.5 → 1.3.1 → 1.3.2 → **1.4.6 → 1.4.7** → 1.4.9 → 1.5.1 → 1.5.2 → 1.5.3 → 1.5.4 → 1.6.1 → 1.6.2 → 1.6.3 → 1.7.2 → 1.7.3

Implikasi untuk produk:

- Modul **pemasukan dan pengeluaran (3.8)** dan **laporan keuangan (3.9)** ada di jalur kritis. Keterlambatannya langsung menggeser UAT dan tanggal selesai proyek.
- Seluruh fase pengujian (1.5) kritis, jadi keterlambatan UAT langsung menggeser penyelesaian proyek.
- Modul pengumuman (1.4.5), data penghuni (1.3.4), dan unit testing fase 1 (1.3.5) punya kelonggaran 4 hari. Pengingat tagihan (1.4.3) dan dashboard (1.4.8) punya kelonggaran 1 hari.

### 14.4 Pengujian dan penerimaan

| Tahap | Isi | WBS |
|---|---|---|
| Unit testing fase 1 | Menguji modul akun, kamar, dan penghuni; menindaklanjuti bug | 1.3.5 |
| Integrasi dan unit testing | Mengintegrasikan modul fase 1 dan 2; unit test setiap modul | 1.4.9 |
| Skenario UAT | Acceptance criteria 3.1 sampai 3.10 diturunkan menjadi kasus uji beserta data uji, lalu direviu bersama pengelola | 1.5.1 |
| Pelaksanaan UAT | Seluruh skenario dijalankan bersama pengelola; temuan dicatat berdasarkan prioritas | 1.5.2 |
| Perbaikan dan uji ulang | Seluruh temuan prioritas tinggi diperbaiki dan lulus uji ulang | 1.5.3 |
| Laporan pengujian | Skenario, hasil, tindak lanjut, dan pernyataan lulus UAT dari pengelola | 1.5.4 |

UAT berlangsung satu minggu, pada minggu ke-10 (1 sampai 7 Desember 2026). Pengujian dan perbaikan harus selesai dalam periode itu [T6 no. 6].

Setiap ID kebutuhan pada [§7](#7-kebutuhan-fungsional-per-modul) sebaiknya punya minimal satu kasus uji di skenario UAT, supaya keterlacakan dari charter sampai hasil uji tetap utuh.

### 14.5 Peluncuran [T8 1.6]

1. Mendaftarkan domain dan mengarahkannya ke server produksi.
2. Memasang sistem di server produksi dan memverifikasi akses lewat domain.
3. Mengonfigurasi backup berkala dan menguji pemulihan data.
4. Memasukkan data awal (kamar, penghuni, transaksi), lalu memvalidasinya bersama pengelola.
5. Menyusun panduan pengguna dan melatih pemilik serta penjaga kos.

---

## 15. Hal yang Belum Diatur Charter

Daftar ini **bukan keputusan**. Setiap butir dibawa ke BA/PM untuk dikonfirmasi ke pemilik kos. Usulan atau asumsi kerja yang sudah dipakai tim di repo ditulis apa adanya dan tetap perlu disetujui.

| No | Pertanyaan | Modul | Usulan atau asumsi kerja saat ini |
|---|---|---|---|
| Q1 | Calon penghuni booking tanpa login atau perlu registrasi? Bagaimana booking yang disetujui menjadi akun Penghuni? | 3.1, 3.3 | **Dijawab tim 10 Des 2026 (CR-01):** booking lewat WhatsApp tanpa akun; setelah sepakat, Pemilik mendaftarkan akun dan data hunian sekaligus |
| Q2 | Apakah Penjaga Kos boleh mengelola data kamar, data penghuni, catatan keuangan, dan melihat riwayat transaksi? | 3.2, 3.4, 3.5, 3.8 | Asumsi: Penjaga hanya melihat data penghuni, tanpa foto KTP |
| Q3 | Kapan dan oleh siapa status kamar berubah dari Terbooking menjadi Terisi, dan kembali menjadi Kosong? | 3.2, 3.3 | **Dijawab tim 10 Des 2026 (CR-01):** Terbooking diubah manual oleh Pemilik atau Penjaga Kos setelah sepakat di WhatsApp; otomatis Terisi saat penghuni didaftarkan; otomatis Kosong saat penghuni keluar |
| Q4 | Apa yang terjadi pada DP dan status kamar jika booking ditolak? | 3.3 | **Tidak berlaku lagi (CR-01):** tidak ada DP dan tidak ada persetujuan booking di aplikasi. Kamar yang batal dikembalikan ke Kosong oleh pengelola |
| Q5 | Nominal DP dan deposit: tetap atau per kamar? Apakah DP sama dengan deposit? | 3.3, 3.8 | **DP dijawab tim 10 Des 2026 (CR-01):** tidak ada DP. Deposit sebagai kategori pemasukan (contoh charter) masih perlu dikonfirmasi bersama Q7 |
| Q6 | Tanggal jatuh tempo: tanggal tetap tiap bulan atau mengikuti tanggal masuk penghuni? | 3.5 | Asumsi: ikut tanggal masuk; tanggal 29-31 dibulatkan ke 28 |
| Q7 | Daftar kategori pemasukan dan pengeluaran serta format laporan keuangan | 3.8, 3.9 | Menurut asumsi charter ditetapkan bersama pemilik |
| Q8 | Notifikasi booking ke pemilik cukup di dalam aplikasi, atau juga lewat email? | 3.3 | **Tidak berlaku lagi (CR-01):** pesan booking langsung masuk ke WhatsApp pengelola |
| Q9 | Apakah penghuni dapat melihat status pembayaran dan riwayat transaksinya sendiri? | 3.5 | Asumsi: penghuni melihat status dan riwayat miliknya sendiri (menunggu konfirmasi pemilik) |
| Q10 | Siapa yang boleh membuat komplain umum: hanya penghuni, atau juga pemilik dan penjaga kos? | 3.6 | Asumsi: hanya penghuni yang membuat komplain umum (menunggu konfirmasi pemilik) |
| Q11 | Bagaimana jika bukti pembayaran bulanan tidak valid? Apakah bisa ditolak dan diunggah ulang? | 3.5 | Asumsi: Pemilik dapat menolak bukti dengan alasan, lalu penghuni mengunggah ulang (menunggu konfirmasi pemilik) |
| Q12 | Apakah pembayaran sewa yang sudah diverifikasi otomatis tercatat sebagai pemasukan, atau dicatat manual? | 3.5, 3.8, 3.9 | Asumsi: pembayaran yang diterima Pemilik otomatis tercatat sebagai pemasukan sewa (menunggu konfirmasi pemilik) |
| Q13 | Apakah komplain umum juga memakai status diterima/diproses/selesai dan boleh disertai foto? | 3.6 | Asumsi: komplain umum memakai status yang sama dan boleh disertai foto (menunggu konfirmasi pemilik) |
| Q14 | Pengumuman disampaikan di dalam aplikasi saja, atau juga lewat kanal lain yang tidak berbayar? | 3.7 | Asumsi: pengumuman disampaikan di dalam aplikasi saja (menunggu konfirmasi pemilik) |
| Q15 | Apakah foto KTM dibatasi sama seperti foto KTP (hanya pemilik)? | 3.4, 3.10 | Asumsi: diperlakukan sama dengan foto KTP |
| Q16 | Definisi "komplain aktif" untuk penanda warna di dashboard | 3.10 | Asumsi: komplain yang belum berstatus selesai |

---

## 16. Risiko

### 16.1 Risiko proyek [T11]

| Kode | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| RISK 01 | Data lama di WhatsApp dan Excel terlambat diserahkan atau sulit dipindahkan | Tinggi | Tenggat penyerahan data sebelum M3; pendataan dan penyesuaian data sebelum dipakai di sistem |
| RISK 02 | Permintaan perubahan di luar scope | Tinggi | Scope baseline dan change request formal (WBS 1.8.3) |
| RISK 03 | Pemilik atau penjaga kos tidak tersedia untuk wawancara, persetujuan desain, dan UAT | Tinggi | Menjadwalkan wawancara, persetujuan, dan UAT sejak awal proyek |
| RISK 04 | Pengembangan fase 2 padat karena banyak modul dalam waktu singkat | Sedang | Pembagian kerja sesuai peran, fase 1 dan 2 paralel, monitoring mingguan (WBS 1.8.1, 1.8.2) |
| RISK 05 | Gangguan akses (downtime) hosting | Sedang | Hosting yang andal dan backup berkala (WBS 1.6.3) |
| RISK 06 | Pengelola kesulitan beralih dari cara manual ke sistem | Sedang | Panduan pengguna dan pelatihan (WBS 1.6.4, 1.6.5) |

### 16.2 Cadangan waktu yang diusulkan [T18]

| Risiko | Aktivitas terdampak | Cadangan |
|---|---|---|
| Keterlambatan data awal | Pengumpulan dan input data | 2 hari |
| Keterbatasan ketersediaan pengguna | Persetujuan desain dan UAT | 2 hari |
| Kepadatan pengembangan fase 2 | Integrasi dan pengujian fase 2 | 3 hari |
| Gangguan akses hosting | Deployment dan backup | 1 hari |
| Kesulitan adaptasi pengguna | Pelatihan pengguna | 1 hari |
| **Total** | | **9 hari kerja** |

---

## 17. Kriteria Keberhasilan

Proyek dinyatakan berhasil bila [§4.7]:

1. Seluruh product scope berfungsi sesuai acceptance criteria.
2. Sistem lulus UAT oleh pengelola kos.
3. Seluruh deliverable diserahkan dan diterima pada serah terima resmi.
4. Proyek selesai dalam 13 minggu dan tidak melebihi anggaran Rp1.800.000.
5. Pencatatan kamar, penghuni, pembayaran, pemasukan dan pengeluaran, komplain, dan pengumuman dapat dilakukan lewat sistem tanpa bergantung pada WhatsApp dan Excel.
6. Pengelola mampu mengoperasikan sistem secara mandiri setelah pelatihan.

---

## 18. Deliverable Proyek

| No | Deliverable | Kriteria penerimaan [T5] | WBS [T7] |
|---|---|---|---|
| 1 | Dokumen kebutuhan sistem | Disusun dari hasil wawancara dan disetujui pemilik kos | 1.1.2, 1.1.3, 1.1.4 |
| 2 | Desain sistem (ERD, wireframe, mockup UI/UX) | Mencakup seluruh product scope dan disetujui pengelola sebelum pengembangan dimulai | 1.2.1 sampai 1.2.5 |
| 3 | Sistem informasi KOSMAN | Seluruh modul 3.1 sampai 3.10 berjalan terintegrasi di server produksi dan lulus UAT oleh pengelola | 1.3.2 sampai 1.3.5, 1.4.1 sampai 1.4.9, 1.6.2 |
| 4 | Dokumentasi sistem | Memuat struktur basis data, arsitektur sistem, dan petunjuk konfigurasi; diserahkan saat serah terima | 1.7.2 |
| 5 | Panduan pengguna | Memuat petunjuk pengoperasian bagi pemilik dan penjaga kos, dan dipakai dalam pelatihan | 1.6.4 |
| 6 | Laporan pengujian (UAT) | Memuat skenario, hasil pengujian bersama pengelola, dan tindak lanjut perbaikan | 1.5.1 sampai 1.5.4 |

Catatan: panduan pengguna menurut charter ditujukan untuk **pemilik dan penjaga kos**. Charter tidak menyebut panduan untuk penghuni atau calon penghuni.

---

## 19. Pengendalian Perubahan

- Scope baseline terdiri dari Project Scope Statement (bab 4 charter), WBS, dan WBS Dictionary. Baseline berlaku setelah charter disetujui sponsor (WBS 1.1.5) [§5.4].
- Setiap permintaan fitur baru atau perubahan fitur setelah itu dicatat sebagai **change request** (WBS 1.8.3). Dampaknya terhadap jadwal, biaya, dan sumber daya dianalisis, dan perubahan baru dikerjakan setelah disetujui sponsor.
- Perubahan jadwal juga lewat change request dan baru berlaku setelah disetujui sponsor [§16].
- PRD ini mengikuti scope baseline. Jika charter berubah lewat change request yang disetujui, PRD diperbarui dan perubahannya dicatat di riwayat revisi di bawah.

### 19.1 Daftar change request

| No | Perubahan | Alasan | Dampak | Status |
|---|---|---|---|---|
| CR-01 | **Booking lewat WhatsApp, tanpa DP.** Menggantikan FR-BKG-01 sampai 05 dengan FR-BKG-W1 sampai W5 (modul 3.3). Status "Terbooking" diubah manual oleh Pemilik atau Penjaga Kos; penghuni didaftarkan Pemilik dalam satu langkah (akun dan data hunian). | Keputusan tim 10 Des 2026: pemesanan dan kesepakatan dilakukan di WhatsApp, tanpa DP. Alasan bisnis dilengkapi PM saat mengajukan CR ke sponsor. | Modul 3.3 jauh lebih kecil: form booking, unggah DP, notifikasi, dan antrean persetujuan tidak dibangun (WBS 1.4.1 sekitar 5 hari kerja). Kriteria penerimaan deliverable 3.3 perlu diganti. Tabel `Booking` di skema tidak dipakai. | Keputusan tim 10 Des 2026, **menunggu persetujuan sponsor** |
| CR-02 | **Jenis kelamin penghuni.** Data penghuni bertambah kolom wajib jenis kelamin, untuk penghuni dan pasangan sekamarnya, dipilih pengelola di form penghuni. | Permintaan tim saat pengembangan modul 3.4. | Migrasi skema untuk kolom jenis kelamin penghuni dan pasangan. | Sudah dikerjakan 10 Des 2026, **menunggu persetujuan sponsor**. Scan KTP/KTM (OCR) yang semula bagian dari CR ini dihapus 20 Des 2026 |

---

## 20. Matriks Keterlacakan

| Modul | Tujuan | Product scope (T4, nomor di §6.1) | WBS | Kebutuhan PRD | Fase |
|---|---|---|---|---|---|
| 3.1 Akun dan hak akses | semua | 15 | 1.3.2 | FR-AKN-01 s.d. 04 | 1 |
| 3.2 Pengelolaan kamar | G1 | 1 | 1.3.3 | FR-KMR-01 s.d. 05 | 1 |
| 3.3 Booking dan persetujuan | G3 | 3, 4, 5, 6, 7 | 1.4.1 | FR-BKG-01 s.d. 05; setelah CR-01: FR-BKG-W1 s.d. W5 | 2 |
| 3.4 Data penghuni | G4 | 8 | 1.3.4 | FR-PNG-01 s.d. 02 | 1 |
| 3.5 Pembayaran dan riwayat | G5 | 4, 6, 9, 10 | 1.4.2, 1.4.3 | FR-BYR-01 s.d. 08 | 2 |
| 3.6 Komplain | G6 | 11, 12 | 1.4.4 | FR-KML-01 s.d. 06 | 2 |
| 3.7 Pengumuman | G7 | 13 | 1.4.5 | FR-PGM-01 s.d. 02 | 2 |
| 3.8 Pemasukan dan pengeluaran | G8 | 14 | 1.4.6 | FR-KEU-01 s.d. 04 | 2 |
| 3.9 Laporan keuangan | G9 | 16 | 1.4.7 | FR-LAP-01 s.d. 07 | 2 |
| 3.10 Dashboard kamar | G1, G2 | 2 | 1.4.8 | FR-DSB-01 s.d. 07 | 2 |

---

## 21. Catatan Ketidakkonsistenan di Charter

Ditemukan saat membaca charter. Tidak mengubah kebutuhan produk, tetapi sebaiknya dirapikan sebelum charter disahkan.

| No | Lokasi | Temuan |
|---|---|---|
| 1 | Tabel 1 dan §3.2 vs sampul dan Tabel 3 | Nama PM ditulis "Dzaky Fisalam" dan "Dzaky Fissalam Sofyan" |
| 2 | Sampul vs Tabel 3 | "Fitra Nur Ayuni" vs "Fitria Nur Ayuni"; "Jovita Auliya Durotunnashah" vs "Durotunashah" |
| 3 | Tabel 9 vs Tabel 21 | Periode M6: "8 - 20 Des 2026" vs "8 - 21 Des 2026". Periode M7: "21 - 29 Des 2026" vs "15 - 29 Des 2026" |
| 4 | Tabel 6 no. 5 | Merujuk "bagian C.2", padahal tim proyek ada di subbab 3.2 |
| 5 | Bab 15 dan 16 | Gantt chart dirujuk sebagai "Gambar 2" (seharusnya Gambar 4); penanda milestone dirujuk sebagai "Tabel 10" (seharusnya Tabel 22) |
| 6 | Bab 10 vs Bab 12 | Nomor Tabel 15, 16, dan 17 dipakai dua kali (dependency dan estimasi sumber daya/durasi/PERT). Daftar tabel hanya memuat versi bab 12 |
| 7 | Tujuan 6 vs product scope | Tujuan hanya menyebut "laporan kerusakan fasilitas", sedangkan scope juga mencakup komplain umum area bersama |
| 8 | Product scope vs modul 3.4 | Batasan "hanya dapat dilihat pemilik" hanya menyebut foto KTP, sedangkan data penghuni berisi foto KTP/KTM (lihat Q15) |

---

## 22. Glosarium

| Istilah | Arti dalam dokumen ini |
|---|---|
| Admin | Pemilik (admin sistem 1) dan Penjaga Kos (admin sistem 2) [T2] |
| Booking | Menurut charter: pemesanan kamar oleh calon penghuni, disertai unggah bukti DP. Setelah CR-01: pemesanan lewat WhatsApp ke pengelola, tanpa DP |
| DP | Uang muka booking yang dibuktikan dengan unggah bukti transfer. Tidak dipakai setelah CR-01 |
| Deposit | Contoh kategori pemasukan menurut charter. Bukan DP; aturannya masih menunggu Q7 |
| Terbooking | Status kamar yang sudah disepakati lewat WhatsApp tetapi penghuninya belum masuk. Diubah manual oleh Pemilik atau Penjaga Kos (CR-01) |
| Komplain per kamar | Laporan kerusakan fasilitas di kamar tertentu, dapat disertai foto |
| Komplain umum (central) | Tiket untuk masalah area bersama, misalnya selokan tersumbat |
| Penunggak | Penghuni yang masih memiliki tagihan belum lunas sampai dengan bulan yang dipilih pada laporan |
| H-3 | Tiga hari sebelum tanggal jatuh tempo |
| UAT | User Acceptance Testing, pengujian penerimaan bersama pengelola kos |
| Change request | Permintaan perubahan scope atau jadwal yang harus disetujui sponsor (WBS 1.8.3) |
| Jalur kritis | Rangkaian aktivitas tanpa kelonggaran waktu; keterlambatannya menggeser tanggal selesai proyek |

---

## Riwayat Revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 9 Desember 2026 | Versi awal, disusun dari Project Charter Kelompok 3 (status Draft) |
| 1.1 | 10 Desember 2026 | Menambah daftar change request (§19.1): CR-01 booking lewat WhatsApp tanpa DP, CR-02 scan KTP/KTM. Modul 3.3, alur 8.1, BR-03, BR-06, data Booking, Q1, Q3, Q4, Q5, Q8, dan glosarium diberi catatan perubahan. Teks asal charter tetap dipertahankan |
| 1.2 | 11 Desember 2026 | §15: Q9 sampai Q14 diisi asumsi kerja sesuai aplikasi, menunggu konfirmasi pemilik |
| 1.3 | 19 Desember 2026 | Melengkapi aturan pasangan sekamar (modul 3.4, §10), ukuran kamar (§10), kanal notifikasi in-app (BR-09), dan definisi Penunggak (§22) |
| 1.4 | 20 Desember 2026 | CR-02: scan KTP/KTM (OCR) dihapus, tersisa kolom jenis kelamin |
