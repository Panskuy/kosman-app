# KOSMAN: Task Pengembangan Aplikasi

Sistem Manajemen Kos-Kosan untuk **Zanjabila Kos**. Aplikasi web.

Sumber: `Project_Charter_Kel3_upd_AND.docx` (Product Scope Tabel 4, Deliverable 3.1–3.10 Tabel 5, WBS Dictionary Tabel 8, Daftar Aktivitas Tabel 13, Dependency Tabel 15–16, CPM Tabel 20).

File ini hanya berisi pekerjaan **aplikasi** (WBS 1.3 Pengembangan Fase 1, 1.4 Pengembangan Fase 2, plus bagian teknis dari 1.5 dan 1.6). Wawancara, charter, desain di Figma, penyusunan laporan UAT, panduan, pelatihan, evaluasi, serah terima, dan manajemen proyek tidak dimasukkan.

Kriteria penerimaan (✅ AC) diambil dari charter. Sub-task di bawahnya adalah rincian teknis dari aktivitas di charter.

---

## 0. Ringkasan

| Item | Isi |
|---|---|
| Platform | Web (bukan mobile) |
| Stack saat ini (repo) | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Database & auth | PostgreSQL, Prisma 6, Better Auth |
| Belum ditentukan | Library PDF/Excel, hosting produksi. Lihat [Keputusan Teknis](#8-keputusan-teknis-yang-perlu-diambil) |
| Fase 1 | Minggu 5–7 (27 Okt – 16 Nov 2026): setup, akun, kamar, penghuni |
| Fase 2 | Minggu 6–9 (3 – 30 Nov 2026): booking (lewat WhatsApp sejak CR-01), pembayaran, notifikasi, komplain, pengumuman, keuangan, laporan, dashboard, integrasi |
| UAT | Minggu 10 (1 – 7 Des 2026) |
| Rilis | Minggu 11–12 (8 – 21 Des 2026) |
| Anggaran infra | Domain Rp200rb, hosting + DB Rp1,2jt, storage Rp100rb (per tahun). Tools wajib versi gratis |

### Tim (kode peran dipakai di task)

| Kode | Peran | Nama |
|---|---|---|
| BE | Backend Developer | Pandega Rineksa Ndaru |
| FE | Frontend Developer | Jovita Auliya Durotunnashah |
| DB | Database | Aisyah Ridhalillah Putri |
| QA | Tester / QA | Naj'wa Dariel Magdaniah |
| UI | UI/UX Designer | Fitra Nur Ayuni |
| BA | Business Analyst | Muhammad Reyhan Andrianto |
| PM | Project Manager | Dzaky Fissalam Sofyan |

---

## 1. Peran dan Hak Akses

Charter menetapkan **tiga jenis akun**: Pemilik, Penjaga Kos, Penghuni. Calon penghuni bukan salah satu dari tiga akun itu, tapi tetap harus bisa melihat kamar dan booking (lihat [Pertanyaan Terbuka](#9-pertanyaan-terbuka) Q1). Sejak CR-01 (keputusan tim 10 Des 2026, menunggu persetujuan sponsor) booking dilakukan lewat WhatsApp tanpa DP dan tanpa akun; tiga baris booking charter diganti dua baris bertanda CR-01.

| Fitur | Pemilik | Penjaga Kos | Penghuni | Calon Penghuni |
|---|:-:|:-:|:-:|:-:|
| Lihat daftar kamar publik (tipe, harga, fasilitas, foto, status) | ✔ | ✔ | ✔ | ✔ |
| Tambah / ubah data kamar (tipe, harga, fasilitas, foto) | ✔ | ✖ | ✖ | ✖ |
| Perbarui status kamar | ✔ | ✔ | ✖ | ✖ |
| Pesan kamar lewat WhatsApp, tanpa DP (CR-01) | – | – | – | ✔ |
| Tandai kamar Terbooking setelah sepakat di WhatsApp (CR-01) | ✔ | ✔ | ✖ | ✖ |
| Kelola data penghuni | ✔ | ? (Q2) | ✖ | ✖ |
| Lihat foto KTP/KTM | ✔ | ✖ | ✖ | ✖ |
| Unggah bukti pembayaran bulanan | ✖ | ✖ | ✔ | ✖ |
| Verifikasi pembayaran bulanan | ✔ | ✖ | ✖ | ✖ |
| Lihat status pembayaran bulan berjalan | ✔ | ✔ | milik sendiri | ✖ |
| Riwayat transaksi pembayaran | ✔ | ? (Q2) | milik sendiri | ✖ |
| Terima pengingat tagihan H-3 | ✖ | ✖ | ✔ | ✖ |
| Buat komplain per kamar (fasilitas) | ✖ | ✖ | ✔ | ✖ |
| Buat komplain umum (tiket central) | ✖ | ✖ | ✔ | ✖ |
| Perbarui status komplain | ✔ | ✔ | ✖ | ✖ |
| Baca komplain umum | ✔ | ✔ | hanya tiket buatannya | ✖ |
| Kirim broadcast pengumuman | ✔ | ✔ (sebagai admin) | ✖ | ✖ |
| Terima pengumuman | ✖ | ✖ | ✔ | ✖ |
| Catat pemasukan / pengeluaran | ✔ | ✖ | ✖ | ✖ |
| Laporan keuangan + unduh PDF/Excel | ✔ | ✖ | ✖ | ✖ |
| Dashboard kamar | ✔ (lengkap) | ✔ (tanpa foto KTP) | ✖ | ✖ |

`?` = tidak disebut eksplisit di charter, perlu dikonfirmasi.

---

## 2. Aturan Bisnis Inti

**Status kamar:** `KOSONG` → `TERBOOKING` → `TERISI` (dan bisa kembali ke `KOSONG`).
- Charter: berubah otomatis menjadi `TERBOOKING` setelah pemilik menyetujui booking. **CR-01:** diubah manual oleh Pemilik atau Penjaga Kos setelah sepakat di WhatsApp, lalu otomatis `TERISI` saat penghuni didaftarkan.
- Perubahan status tidak boleh menimbulkan bentrok data (dua admin mengubah status bersamaan, kamar berpenghuni diubah ke kosong, dsb.).
- Ketersediaan tampil real-time di daftar kamar.

**Status pembayaran bulanan:** `BELUM_BAYAR` → `MENUNGGU_VERIFIKASI` (bukti diunggah) → `LUNAS` (diverifikasi pemilik).
- Status jadi lunas **hanya** setelah bukti diverifikasi pemilik.
- Pengingat otomatis dikirim **H-3 sebelum jatuh tempo** lewat kanal **tidak berbayar**. Tim memilih notifikasi in-app (10 Des 2026). WhatsApp Business API dan SMS gateway di luar scope.

**Status komplain:** `DITERIMA` → `DIPROSES` → `SELESAI`.
- Komplain per kamar: wajib bisa melampirkan foto.
- Komplain umum (area bersama, contoh: selokan tersumbat): berbentuk tiket, hanya bisa dibaca pemilik, penjaga kos, dan pembuat tiket.
- Kamar yang punya komplain aktif (belum `SELESAI`) tampil dengan warna berbeda di dashboard.

**Keuangan:**
- Pemasukan contohnya deposit dan sewa bulanan. Pengeluaran contohnya servis AC.
- Dicatat per kategori dan nominal. Daftar kategori ditetapkan bersama pemilik.
- Tidak ada akuntansi lanjutan (neraca, pajak, laba-rugi formal).

**Privasi:** foto KTP/KTM hanya untuk Pemilik. Ini harus dibatasi di **API/server**, bukan cuma disembunyikan di UI.

---

## 3. Entitas Data (acuan ERD)

ERD dirancang DB di WBS 1.2.2. Daftar minimum yang harus tercakup:

| Entitas | Field penting |
|---|---|
| `User` | nama, email/username, password hash, role (`PEMILIK`, `PENJAGA`, `PENGHUNI`) |
| `Kamar` | nomor/nama, tipe (`AC`/`NON_AC`), harga, fasilitas, foto (banyak), status |
| `Penghuni` | relasi ke `User` dan `Kamar`, foto KTP/KTM, jenis kelamin (CR-02), no HP aktif, kontak darurat, tanggal masuk, tanggal jatuh tempo |
| `Booking` | **Tidak dipakai sejak CR-01** (booking lewat WhatsApp). Tabelnya masih ada di skema dan dihapus lewat migrasi baru setelah CR disetujui |
| `Pembayaran` | penghuni, periode (bulan/tahun), nominal, bukti, status, diverifikasi oleh, waktu verifikasi |
| `Komplain` | jenis (`KAMAR`/`UMUM`), kamar (jika per kamar), pembuat, deskripsi, foto, status, riwayat status |
| `Pengumuman` | judul, isi, pengirim, waktu |
| `TransaksiKeuangan` | jenis (`PEMASUKAN`/`PENGELUARAN`), kategori, nominal, tanggal, keterangan, relasi opsional ke `Pembayaran` (relasi ke `Booking` ikut dihapus bersama tabelnya) |
| `KategoriKeuangan` | nama, jenis |
| `Notifikasi` (opsional) | penerima, tipe, isi, status kirim, waktu |

---

## 4. Urutan Kerja dan Jalur Kritis

```
1.3.1 Setup ──┬─> 1.3.2 Auth ──┬─> 1.4.1 Booking (WhatsApp, CR-01)
              │                ├─> 1.4.2 Pembayaran ──┬─> 1.4.3 Pengingat H-3
              │                │                      └─┐
              │                ├─> 1.4.4 Komplain ──────┼─> 1.4.8 Dashboard
              ├─> 1.3.3 Kamar ─┼────────────────────────┘
              │                ├─> 1.4.5 Pengumuman
              └─> 1.3.4 Penghuni├─> 1.4.6 Keuangan ──> 1.4.7 Laporan
                                │
   1.3.5 Unit Test Fase 1 ──────┴──── semua modul 1.4.x ──> 1.4.9 Integrasi ──> UAT
```

- **Jalur kritis (tidak ada kelonggaran):** 1.3.1 → 1.3.2 → 1.4.6.1 → 1.4.6.2 → 1.4.7 → 1.4.9. Terlambat di sini = UAT dan tanggal selesai proyek ikut mundur.
- Fase 2 boleh mulai setelah 1.3.2.3 (hak akses terverifikasi), tanpa menunggu unit test fase 1 selesai. Akibatnya minggu 6–7 padat (RISK 04).
- Float terbesar (4 hari): 1.3.4 Penghuni, 1.3.5 Unit Test Fase 1, 1.4.5 Pengumuman.
- Float 1 hari: 1.4.2.1, 1.4.3, 1.4.8. Jangan ditunda.

Durasi di bawah dalam **hari kerja**, dari Tabel 13.

---

## 5. Fase 1 (M3, minggu 5–7)

### 1.3.1 Setup Lingkungan, Repositori & Hosting
PIC: BE · 2 hari · Minggu 5 · Risiko: RISK 05 · **Kritis**

- [ ] 1.3.1.1 Buat repositori dan struktur proyek (0,5 hari)
  - [ ] Repo GitHub + branch `main`/`dev`, aturan PR (repo dan `main` sudah ada; branch `dev` dan aturan PR belum)
  - [x] Struktur folder Next.js (`src/app`, `src/lib`, `src/components`, `src/server`, `src/features`), lihat `docs/STRUKTUR-FOLDER.md`
  - [ ] ESLint, Prettier, `.env.example` (ESLint dan `.env.example` sudah ada; Prettier belum dipasang)
- [ ] 1.3.1.2 Siapkan lingkungan pengembangan dan hosting awal (1 hari)
  - [x] Pasang PostgreSQL + Prisma 6, skema awal semua modul, migrasi `init`
  - [x] Pilih penyimpanan file untuk foto kamar, KTP/KTM, bukti bayar, foto komplain (disk server, `src/server/storage`)
  - [x] Dockerfile, `docker-compose.yml` (PostgreSQL lokal), CI GitHub Actions (prisma validate, typecheck, lint, test, build)
  - [ ] Deploy preview/staging awal
- [ ] 1.3.1.3 Verifikasi semua anggota tim bisa mengakses lingkungan kerja (0,5 hari)

✅ AC: Seluruh anggota tim dapat mengakses lingkungan kerja bersama.

### 1.3.2 Autentikasi dan Hak Akses → Deliverable 3.1
PIC: BE · 5 hari · Minggu 5–7 · Risiko: RISK 02 · **Kritis**
Butuh: 1.3.1.3

- [x] 1.3.2.1 Bangun fitur login dan pengelolaan akun (2 hari)
  - [x] Model `User` + role (Better Auth + plugin admin)
  - [x] Konfigurasi sesi Better Auth + route `/api/auth/*`
  - [x] Halaman login + tombol keluar (rate limit 5x/menit, redirect aman per role)
  - [x] Halaman Akun Pengguna (`/admin/pengguna`, hanya Pemilik): daftar akun, buat akun Penjaga Kos / Penghuni, reset password (sesi lama dikeluarkan), nonaktifkan / aktifkan akun
  - [x] Ganti password sendiri (semua role, lewat `authClient.changePassword`, rate limit 5x/menit, sesi di perangkat lain dikeluarkan): `/admin/akun`, `/penghuni/profil`
- [ ] 1.3.2.2 Terapkan pembatasan hak akses untuk tiga jenis akun (2 hari)
  - [x] Matriks izin di `src/config/permissions.ts`
  - [x] Middleware cek cookie sesi untuk `/admin/*` dan `/penghuni/*`
  - [x] Layout `/admin` (Pemilik, Penjaga) dan `/penghuni` (Penghuni) cek role di server
  - [ ] Guard `requirePermission` di setiap Server Action / route handler (dikerjakan per modul). Sudah: semua Server Action akun, kamar, penghuni, dan pembayaran memanggil `requirePermission`; `/api/files` cek sesi dan izin untuk `privat/identitas`, `privat/bukti-bayar`, dan `privat/komplain`; Server Action dan query komplain juga. Modul fase 2 lain menyusul
  - [x] Kerangka admin + menu berbeda per role (`src/config/navigation.ts`)
- [ ] 1.3.2.3 Verifikasi hak akses Pemilik, Penjaga Kos, Penghuni sesuai [matriks §1](#1-peran-dan-hak-akses) (1 hari)

✅ AC: Tersedia akun Pemilik (akses penuh termasuk laporan keuangan), akun Penjaga Kos (kelola komplain fasilitas, perbarui status kamar, lihat dashboard kamar tanpa foto KTP), dan akun Penghuni (unggah bukti pembayaran dan buat komplain), dengan hak akses berbeda.

### 1.3.3 Modul Data Kamar → Deliverable 3.2
PIC: BE + FE · 5 hari · Minggu 5–7 · Risiko: RISK 01 · Float 3 hari
Butuh: 1.3.1.3

- [x] 1.3.3.1 Bangun API data kamar dan status ketersediaan (2 hari) [BE]
  - [x] CRUD kamar: tipe AC/Non-AC, harga, fasilitas, foto (`features/kamar/server`)
  - [x] Upload dan hapus foto kamar (maks 8, JPG/PNG/WebP 5 MB, tipe dicek dari isi file)
  - [x] Ubah status (`KOSONG`/`TERBOOKING`/`TERISI`): tidak bisa `KOSONG` selama ada penghuni di kamar
  - [x] Cegah bentrok data: ubah status hanya berhasil jika status belum diubah orang lain (cek status lama dalam transaksi)
  - ~~Tolak `KOSONG` jika masih ada booking `DISETUJUI`~~ Gugur oleh CR-01: tidak ada data booking di aplikasi
- [x] 1.3.3.2 Buat antarmuka pengelolaan data kamar (2 hari) [FE]
  - [x] Halaman daftar kamar publik untuk calon penghuni (`/kamar`, tanpa cache)
  - [x] Halaman detail kamar (`/kamar/[slug]`, admin `/admin/kamar/[slug]`; slug dari nomor kamar, mis. `/kamar/a3`)
  - [x] Form tambah/ubah kamar + kelola foto + hapus kamar (Pemilik)
  - [x] Kontrol ubah status (Pemilik dan Penjaga), filter status di `/admin/kamar`
- [ ] 1.3.3.3 Verifikasi terhadap AC deliverable 3.2 (1 hari)

✅ AC: Data kamar (tipe, harga, fasilitas, foto) dan status ketersediaan (terisi, kosong, terbooking) dapat dikelola; perubahan status tidak menimbulkan bentrok data.

### 1.3.4 Modul Data Penghuni → Deliverable 3.4
PIC: BE + FE · 5 hari · Minggu 5–7 · Risiko: RISK 01 · Float 4 hari
Butuh: 1.3.1.3

- [x] 1.3.4.1 Bangun API penyimpanan data penghuni (2 hari) [BE]
  - [x] CRUD penghuni: foto KTP/KTM, no HP aktif, kontak darurat (`features/penghuni/server`)
  - [x] Hubungkan penghuni ke akun `User` (akun dibuat dulu di Akun Pengguna) dan `Kamar`
  - [x] Simpan tanggal masuk dan hari jatuh tempo bulanan (asumsi Q6: ikut tanggal masuk, maks tanggal 28)
  - [x] Foto KTP/KTM disimpan privat (`privat/identitas`); `/api/files` hanya melayani Pemilik, path tidak di-query untuk Penjaga
  - [x] Pindah kamar, keluarkan penghuni (data tetap tersimpan), hapus data salah input (jika belum punya tagihan)
- [x] 1.3.4.2 Buat antarmuka input dan pengelolaan data penghuni (2 hari) [FE]
  - [x] Daftar penghuni (aktif / sudah keluar), detail, form tambah/ubah, upload KTP/KTM
  - [x] Saat penghuni ditempatkan, status kamar jadi `TERISI`; saat keluar/pindah, kamar lama jadi `KOSONG` (asumsi Q3)
  - [x] Penjaga Kos hanya melihat, tanpa foto identitas (asumsi Q2)
- [ ] 1.3.4.3 Verifikasi terhadap AC deliverable 3.4 (1 hari)

✅ AC: Foto KTP/KTM, nomor HP aktif, dan kontak darurat penghuni tersimpan dan dapat dikelola.

### 1.3.5 Unit Testing Fase 1
PIC: QA (+ BE, FE) · 3 hari · Minggu 7 · Risiko: RISK 04
Butuh: 1.3.2.3, 1.3.3.3, 1.3.4.3

- [ ] 1.3.5.1 Susun skenario uji modul akun, kamar, penghuni (1 hari)
  - [x] Unit test otomatis (Vitest, `npm test`): matriks izin, redirect login, validasi form, storage, akses file KTP, aturan status kamar/penghuni
  - [ ] Skenario uji manual QA di browser (per role)
- [ ] 1.3.5.2 Eksekusi pengujian seluruh modul fase 1 (1 hari)
- [ ] 1.3.5.3 Tindak lanjuti temuan bug bersama pengembang (1 hari)

✅ AC: Modul fase 1 lulus pengujian dan temuan bug ditindaklanjuti. **→ Milestone M3 (target 16 Nov 2026)**

---

## 6. Fase 2 (M4, minggu 6–9)

Semua modul di bawah butuh **1.3.2.3** (hak akses terverifikasi) selesai dulu.

### 1.4.1 Modul Booking dan Persetujuan → Deliverable 3.3
PIC: BE + FE · 5 hari (PERT: 5,33 hari, σ = 1) · Minggu 6–9 · Risiko: RISK 04 · Float 2 hari

> **CR-01 (keputusan tim 10 Des 2026, menunggu persetujuan sponsor):** booking lewat WhatsApp, tanpa DP dan tanpa akun calon penghuni. Rincian charter (form booking, unggah DP, notifikasi ke pemilik, antrean persetujuan) diganti rincian di bawah. Kebutuhan lengkap: PRD §3.3 bagian "Perubahan CR-01" (FR-BKG-W1 sampai W5).

- [x] 1.4.1.1 Tombol pesan lewat WhatsApp di halaman kamar publik [BE + FE]
  - [x] Kamar Kosong: "Pesan lewat WhatsApp"; kamar lain: "Tanya ketersediaan lewat WhatsApp". Nomor dari env `WA_PENGELOLA`; kosong berarti tombol tidak tampil (FR-BKG-W1)
  - [x] Pesan terisi otomatis: nomor kamar, harga, ukuran, tautan halaman kamar, isian nama dan rencana mulai tinggal (`pesanWaKamar`, FR-BKG-W2)
  - [x] Tanpa DP, tanpa unggahan, tanpa akun calon penghuni (FR-BKG-W3)
- [x] 1.4.1.2 Status kamar dan pendaftaran penghuni setelah sepakat [BE + FE]
  - [x] Pemilik dan Penjaga Kos menandai kamar `TERBOOKING` lewat kontrol ubah status (dibangun di 1.3.3.1, FR-BKG-W4)
  - [x] Pemilik mendaftarkan akun dan data hunian dalam satu langkah, kamar otomatis `TERISI` (dibangun di 1.3.4, FR-BKG-W5)
- [ ] Setelah CR-01 disetujui: hapus tabel `Booking`, relasinya di `User`, `Kamar`, `Penghuni`, `TransaksiKeuangan`, dan TODO folder `bukti-dp` di `/api/files`, lewat migrasi baru [DB + BE]
- [ ] 1.4.1.3 Verifikasi terhadap AC pengganti (1 hari)

✅ AC pengganti (CR-01, usulan): calon penghuni dapat memilih kamar dan menghubungi pengelola lewat WhatsApp dengan pesan berisi kamar yang dipilih; pengelola dapat menandai kamar "Terbooking"; kamar otomatis "Terisi" saat penghuni didaftarkan.

AC asal charter, berlaku sampai CR-01 disetujui: Calon penghuni dapat memilih dan booking kamar serta mengunggah bukti DP; pemilik menerima notifikasi; status kamar otomatis berubah menjadi "Terbooking" setelah pemilik menyetujui.

### 1.4.2 Modul Pembayaran dan Riwayat Transaksi → Deliverable 3.5
PIC: BE + FE · 5 hari · Minggu 6–9 · Risiko: RISK 04 · **Float 1 hari** (1.4.2.1)

- [x] 1.4.2.1 Bangun API pencatatan pembayaran dan status pembayaran (2 hari) [BE]
  - [x] Tagihan bulanan per penghuni (periode, nominal = harga kamar, jatuh tempo): diterbitkan Pemilik per periode (bulan lalu/ini/depan), aman diulang; fungsi `terbitkanTagihanPeriode` siap dipakai cron 1.4.3
  - [x] Penghuni upload bukti pembayaran → status `MENUNGGU_VERIFIKASI` (bukti di storage privat, dibatasi ke tagihan milik sendiri)
  - [x] Pemilik verifikasi → `LUNAS` (atau tolak dengan alasan → kembali `BELUM_BAYAR`, penghuni bisa kirim ulang)
  - [x] Pembayaran yang diverifikasi otomatis tercatat sebagai pemasukan sewa (kategori kode `SEWA`, satu transaksi DB)
  - [x] Status pembayaran per periode (`ambilStatusPeriode`, di `/admin/pembayaran`; dashboard 1.4.8 mengambil status bulan berjalan per kamar lewat `ambilRekapKamar`)
  - [x] Riwayat transaksi (`ambilRiwayatPembayaran`, per halaman)
- [x] 1.4.2.2 Buat antarmuka unggah bukti, verifikasi pemilik, riwayat transaksi (2 hari) [FE]
  - [x] Halaman tagihan penghuni + form upload bukti (`/penghuni/tagihan`, kartu tagihan di `/penghuni/beranda`)
  - [x] Antrian verifikasi untuk Pemilik (lihat bukti, setujui/tolak) di `/admin/pembayaran`
  - [x] Riwayat transaksi (penghuni: miliknya di `/penghuni/tagihan`; pemilik: semua di `/admin/pembayaran/riwayat`)
- [ ] 1.4.2.3 Verifikasi terhadap AC deliverable 3.5 (1 hari)

> 1.4.2.1 adalah prasyarat 1.4.3 dan 1.4.8. Terlambat di sini menggeser keduanya.

✅ AC: Pembayaran bulanan dan bukti yang diunggah penghuni tercatat dan dapat diverifikasi pemilik; status pembayaran bulan berjalan (sudah/belum bayar) dapat dilihat; riwayat transaksi dapat dilihat; pengingat tagihan terkirim otomatis H-3 sebelum jatuh tempo.

### 1.4.3 Modul Notifikasi dan Pengingat Tagihan → Deliverable 3.5
PIC: BE · 4 hari · Minggu 6–9 · Risiko: RISK 04 · **Float 1 hari**
Butuh: 1.4.2.1

- [x] 1.4.3.1 Tentukan kanal notifikasi tidak berbayar dan templat pesan (1 hari)
  - [x] Pilih: **notifikasi in-app** di beranda penghuni (keputusan tim 10 Des 2026; tanpa email, tanpa dependensi baru)
  - [x] Templat pesan pengingat tagihan (`src/features/pembayaran/pengingat.ts`)
- [x] 1.4.3.2 Bangun penjadwal pengingat otomatis H-3 sebelum jatuh tempo (2 hari)
  - [x] Job terjadwal harian (cron) yang mencari tagihan `BELUM_BAYAR` dengan jatuh tempo 3 hari lagi (`/api/cron/pengingat-tagihan`, dipanggil crontab server)
  - [x] Kirim pengingat, catat status kirim, jangan kirim dobel
- [ ] 1.4.3.3 Verifikasi pengiriman pengingat H-3 (1 hari)

✅ AC: Pengingat terkirim H-3 sesuai AC deliverable 3.5.

### 1.4.4 Modul Komplain (Fasilitas dan Umum) → Deliverable 3.6
PIC: BE + FE · 4 hari · Minggu 6–9 · Risiko: RISK 04 · Float 1,5–3 hari

- [x] 1.4.4.1 Bangun API komplain per kamar dan komplain umum (1,5 hari) [BE]
  - [x] Komplain per kamar: judul, deskripsi, maks 3 foto (privat `privat/komplain`); kamar diambil dari data hunian pelapor, bukan dari input
  - [x] Komplain umum (tiket central) untuk area bersama
  - [x] Update status `DITERIMA` → `DIPROSES` → `SELESAI` (Pemilik/Penjaga), hanya maju, dengan catatan dan riwayat per perubahan; bersyarat status lama agar dua petugas tidak saling menimpa
  - [x] Aturan baca: penghuni hanya komplain buatannya (query dibatasi pelapor = sesi, juga untuk foto di `/api/files`); Pemilik dan Penjaga semua
  - [x] Penanda komplain aktif untuk dashboard (aktif = belum `SELESAI`), diambil di `ambilRekapKamar` 1.4.8
- [x] 1.4.4.2 Buat antarmuka tiket komplain beserta foto dan status penanganan (1,5 hari) [FE]
  - [x] Form buat komplain (pilih jenis, judul, deskripsi, foto) di `/penghuni/komplain/baru`; foto diperkecil di browser sebelum dikirim
  - [x] Daftar + detail + riwayat status (`/penghuni/komplain`, beranda "Komplain saya", `/admin/komplain` dengan filter Aktif/Selesai)
  - [x] Kontrol ubah status untuk Pemilik/Penjaga di `/admin/komplain/[id]`
- [ ] 1.4.4.3 Verifikasi terhadap AC deliverable 3.6 (1 hari)

✅ AC: Komplain per kamar dapat dicatat beserta foto dan status penanganan dapat diperbarui (diterima, diproses, selesai). Komplain umum (mis. selokan tersumbat) dapat dibuat sebagai tiket dan hanya dapat dibaca oleh pemilik, penjaga kos, dan pembuat tiket.

### 1.4.5 Modul Broadcast Pengumuman → Deliverable 3.7
PIC: BE + FE · 3 hari · Minggu 6–9 · Risiko: RISK 04 · Float 4 hari

- [x] 1.4.5.1 Bangun API pembuatan dan pengiriman pengumuman (1 hari) [BE]
  - [x] Admin (Pemilik/Penjaga) membuat pengumuman ke semua penghuni (`buatPengumuman`, penulis dari sesi, maks 20 per jam per akun)
  - [ ] Opsional: kirim juga lewat kanal notifikasi 1.4.3 (menunggu modul 1.4.3)
- [x] 1.4.5.2 Buat antarmuka penulisan dan penerimaan pengumuman (1 hari) [FE]
  - [x] Form tulis pengumuman (admin) di `/admin/pengumuman`, beserta daftar yang sudah diterbitkan
  - [x] Daftar pengumuman di beranda penghuni (2 terbaru) dan `/penghuni/pengumuman` (semua, terbaru di atas)
- [ ] 1.4.5.3 Verifikasi terhadap AC deliverable 3.7 (1 hari)

✅ AC: Admin dapat menyampaikan pengumuman kepada penghuni.

### 1.4.6 Modul Pencatatan Pemasukan dan Pengeluaran → Deliverable 3.8
PIC: BE + DB · 4 hari · Minggu 6–9 · Risiko: RISK 04 · **Kritis** (1.4.6.1, 1.4.6.2)

- [ ] 1.4.6.1 Rancang struktur tabel kategori dan nominal transaksi keuangan (1 hari) [DB]
  - [ ] Tabel `KategoriKeuangan` + seed kategori yang disepakati dengan pemilik (tabel dan seed contoh sudah ada; daftar final menunggu Q7)
  - [x] Tabel `TransaksiKeuangan` (jenis, kategori, nominal, tanggal, keterangan)
- [x] 1.4.6.2 Bangun API pencatatan pemasukan dan pengeluaran (2 hari) [BE]
  - [x] CRUD transaksi manual (Pemilik): `catatTransaksi`, `ubahTransaksi`, `hapusTransaksi`; jenis mengikuti kategori; transaksi otomatis tidak bisa diubah atau dihapus
  - [x] Pemasukan otomatis dari pembayaran bulanan yang diverifikasi (1.4.2). Tidak ada pemasukan DP: booking tanpa DP (CR-01)
  - [x] Antarmuka input dan daftar transaksi [FE]: `/admin/keuangan` (per bulan, total pemasukan, pengeluaran, selisih), `/admin/keuangan/baru`, `/admin/keuangan/[id]/ubah`
- [ ] 1.4.6.3 Verifikasi terhadap AC deliverable 3.8 (1 hari)

✅ AC: Pemasukan (mis. deposit, sewa bulanan) dan pengeluaran (mis. servis AC) dapat dicatat dengan kategori dan nominal, serta menjadi bagian dari laporan keuangan bulanan.

### 1.4.7 Modul Laporan Keuangan → Deliverable 3.9
PIC: BE + DB · 4 hari · Minggu 6–9 · Risiko: RISK 02, RISK 04 · **Kritis**
Butuh: 1.4.6.2

- [x] 1.4.7.1 Susun query rekap laporan keuangan bulanan (1 hari) [DB]
  - [x] Total pemasukan dipecah: sewa, deposit, pemasukan lain
  - [x] Daftar penunggak (penghuni dengan tagihan belum lunas)
  - [x] Riwayat transaksi bulan itu
  - [x] Pengeluaran per kategori
- [x] 1.4.7.2 Bangun fitur unduh laporan PDF dan Excel (2 hari) [BE]
  - [x] Halaman laporan dengan filter bulan/tahun (hanya Pemilik) [FE]
  - [x] Export PDF
  - [x] Export Excel (.xlsx)
- [ ] 1.4.7.3 Verifikasi terhadap AC deliverable 3.9 (1 hari)

✅ AC: Laporan bulanan memuat total pemasukan (sewa, deposit, dan pemasukan lain), daftar penunggak, riwayat transaksi, dan pengeluaran per kategori, serta dapat diunduh dalam format PDF atau Excel.

### 1.4.8 Dashboard Kamar → Deliverable 3.10
PIC: BE + FE · 4 hari · Minggu 7–9 · Risiko: RISK 02, RISK 04 · **Float 1 hari**
Butuh: 1.3.3.3, 1.4.2.1, 1.4.4.1

- [x] 1.4.8.1 Bangun API rekap status kamar, penghuni, pembayaran, komplain (1,5 hari) [BE]
  - [x] Satu endpoint yang mengembalikan semua kamar + status + harga + fasilitas + detail penghuni (jika terisi) + status bayar bulan berjalan + flag komplain aktif (`ambilRekapKamar` di `features/dashboard/server/dashboard-queries.ts`)
  - [x] Field foto KTP hanya dikirim jika role = Pemilik (untuk Penjaga path file tidak diambil dari database)
  - [x] Panel "Perlu tindakan" (`ambilPerluTindakan`): bukti bayar menunggu (hanya Pemilik), komplain belum ditanggapi, tagihan lewat jatuh tempo. Tidak ada baris booking: booking lewat WhatsApp (CR-01)
- [x] 1.4.8.2 Buat antarmuka dashboard dengan penanda warna komplain (1,5 hari) [FE]
  - [x] Grid/daftar kamar dengan badge status (terisi/kosong/terbooking)
  - [x] Warna berbeda untuk kamar dengan komplain aktif (tepi merah dan teks "Komplain aktif")
  - [x] Detail penghuni saat kamar diklik (dialog: harga, fasilitas, penghuni, status bayar, komplain aktif)
  - [x] Tampilan Pemilik vs Penjaga (Penjaga lihat status bayar, tanpa foto KTP dan tanpa baris bukti bayar)
- [ ] 1.4.8.3 Verifikasi terhadap AC deliverable 3.10 (1 hari)

✅ AC: Dashboard menampilkan seluruh kamar beserta status (terisi, kosong, terbooking), harga, fasilitas, detail penghuni bila terisi, dan status pembayaran bulan berjalan; foto KTP hanya dapat dilihat pemilik, sedangkan penjaga kos dapat melihat status pembayaran; kamar dengan komplain aktif tampil dengan penanda warna berbeda; status pembayaran menjadi lunas setelah bukti pembayaran diverifikasi pemilik.

### 1.4.9 Integrasi dan Unit Testing
PIC: QA + BE · 4 hari · Minggu 9 · Risiko: RISK 04 · **Kritis**
Butuh: 1.3.5.3 dan 1.4.1.3 s.d. 1.4.8.3

- [ ] 1.4.9.1 Integrasikan seluruh modul fase 1 dan fase 2 (1,5 hari) [BE]
  - [ ] Alur ujung ke ujung: pesan lewat WhatsApp → kamar Terbooking → didaftarkan jadi penghuni → tagihan → pengingat → bayar → verifikasi → masuk laporan
  - [ ] Komplain → muncul di dashboard → selesai → warna hilang
- [ ] 1.4.9.2 Susun dan eksekusi unit test setiap modul (1,5 hari) [QA]
- [ ] 1.4.9.3 Tindak lanjuti temuan bug integrasi (1 hari) [BE]

✅ AC: Seluruh modul terintegrasi dan lulus unit testing. **→ Milestone M4 (target 30 Nov 2026)**

---

## 7. Teknis Menjelang dan Setelah UAT

Bagian ini hanya bagian teknis yang menyentuh aplikasi. Penyusunan skenario dan laporan UAT dikerjakan QA di luar file ini.

### 1.5.3 Perbaikan Bug dan Uji Ulang (minggu 10, kritis)
- [ ] Prioritaskan temuan UAT bersama QA (0,5 hari)
- [ ] Perbaiki temuan prioritas tinggi [BE, FE] (1,5 hari)
- [ ] Uji ulang hasil perbaikan [QA] (1 hari)

✅ AC: Seluruh temuan prioritas tinggi diperbaiki dan lulus uji ulang.

### 1.6.1 Konfigurasi Domain (minggu 11, kritis) [BE]
- [ ] Daftarkan domain, arahkan ke server produksi, verifikasi aktif

### 1.6.2 Deployment ke Server Produksi (minggu 11, kritis) [BE]
- [ ] Siapkan server produksi dan env var produksi
- [ ] Jalankan migrasi DB, deploy aplikasi, aktifkan cron pengingat H-3
- [ ] Verifikasi sistem bisa diakses lewat domain

✅ AC: Sistem dapat diakses melalui domain dan berjalan di server produksi.

### 1.6.3 Konfigurasi Backup Data (minggu 11, kritis) [BE]
- [ ] Tentukan jadwal dan lokasi backup (DB + file upload)
- [ ] Konfigurasi backup berkala
- [ ] Uji pemulihan dari backup

✅ AC: Backup berjalan berkala dan data dapat dipulihkan.

### 1.6.6 Input Data Awal ke Sistem (minggu 11–12) [DB]
- [ ] Bersihkan dan sesuaikan format data dari WhatsApp/Excel
- [ ] Buat skrip import (atau input manual) untuk kamar, penghuni, transaksi awal
- [ ] Validasi data bersama pengelola

✅ AC: Data di sistem sesuai sumber dan divalidasi pengelola.

---

## 8. Keputusan Teknis yang Perlu Diambil

Charter tidak menentukan hal-hal ini. Harus diputuskan di 1.2.1 / 1.3.1, dengan batas biaya hosting + DB Rp1,2 juta/tahun dan storage Rp100 ribu/tahun.

- [x] Database dan ORM: **PostgreSQL + Prisma 6** (skema di `prisma/schema.prisma`)
- [x] Library autentikasi / mekanisme sesi: **Better Auth** (email + password, plugin admin untuk role; pendaftaran publik dimatikan)
- [x] Penyimpanan file: **disk server** di folder `UPLOAD_DIR`, lewat `src/server/storage` (bisa diganti object storage tanpa ubah modul). File `publik/` (foto kamar) bebas dibaca; file `privat/identitas` (KTP/KTM) hanya dilayani untuk Pemilik; `privat/bukti-bayar` untuk Pemilik dan penghuni pemilik tagihannya; `privat/komplain` untuk Pemilik, Penjaga, dan pelapornya; folder privat lain ditolak `/api/files` (folder bukti DP tidak dipakai sejak CR-01). Folder wajib ikut backup VPS
- [x] Kanal pengingat: **notifikasi in-app** di beranda penghuni (10 Des 2026)
- [x] Mekanisme cron untuk pengingat H-3: **crontab server** memanggil `POST /api/cron/pengingat-tagihan` dengan header `CRON_SECRET` sekali sehari (cara pasang di README bagian Produksi)
- [ ] Library export PDF dan Excel
- [ ] Hosting produksi

---

## 9. Pertanyaan Terbuka

Belum dijawab charter. Bawa ke BA/PM sebelum implementasi modul terkait.

1. **[DIJAWAB 10 Des 2026: pemesanan lewat WhatsApp; setelah sepakat, Pemilik mendaftarkan akun dan data hunian sekaligus dengan isian wajib lengkap]** **Akun calon penghuni.** Charter hanya punya tiga akun. Apakah calon penghuni booking tanpa login (isi nama + no HP + upload DP), atau perlu registrasi? Bagaimana booking yang disetujui berubah jadi akun Penghuni?
2. **[ASUMSI dipakai: Penjaga hanya melihat data penghuni, tanpa foto KTP]** **Hak Penjaga Kos** untuk mengelola data penghuni (selain foto KTP) dan melihat riwayat transaksi. Tidak disebut eksplisit.
3. **[ASUMSI dipakai, dikukuhkan CR-01: `TERBOOKING` diubah manual oleh Pemilik atau Penjaga Kos; otomatis `TERISI` saat data penghuni dimasukkan ke kamar; otomatis `KOSONG` saat penghuni keluar/pindah]** **Transisi `TERBOOKING` → `TERISI`.** Kapan dan oleh siapa (saat penghuni masuk? otomatis saat data penghuni dibuat?).
4. **[TIDAK BERLAKU sejak CR-01: tidak ada DP dan tidak ada persetujuan booking di aplikasi]** **Booking ditolak.** Apa yang terjadi pada DP dan status kamar?
5. **[DP: tidak ada (CR-01). ASUMSI dipakai di modul pembayaran: bulan pertama ditagih seperti bulan lain. Nominal deposit belum ditentukan]** **Nominal DP dan deposit.** Tetap atau per kamar? Apakah DP sama dengan deposit?
6. **[ASUMSI dipakai: ikut tanggal masuk; tanggal 29–31 dibulatkan ke 28]** **Tanggal jatuh tempo.** Tanggal tetap tiap bulan atau mengikuti tanggal masuk penghuni?
7. **Kategori pemasukan/pengeluaran** dan **format laporan keuangan.** Menurut asumsi charter ditetapkan bersama pemilik saat analisis kebutuhan.
8. **[TIDAK BERLAKU sejak CR-01: pesanan masuk lewat chat WhatsApp pengelola]** **Notifikasi booking ke pemilik.** Cukup in-app, atau juga email?

---

## 10. Di Luar Scope

Jangan dikerjakan tanpa change request (WBS 1.8.3) yang disetujui sponsor:

- Aplikasi mobile Android/iOS
- Payment gateway / pembayaran online otomatis (tetap lewat unggah bukti)
- Perangkat IoT (smart lock, dll.)
- Notifikasi berbayar (WhatsApp Business API, SMS gateway)
- Akuntansi lanjutan (neraca, pajak, laba-rugi formal)
- Integrasi pihak ketiga yang tidak disebut di kebutuhan

---

## 11. Catatan Perubahan

### 20 Des 2026

- **Scan KTP/KTM (OCR) dihapus**, karena di luar charter. Nama, jenis identitas, dan jenis kelamin diisi pengelola sendiri; unggah foto KTP/KTM tetap wajib (Deliverable 3.4). Dependensi `tesseract.js` dan `@tesseract.js-data/ind`, folder `public/ocr`, dan izin CSP `'wasm-unsafe-eval'` ikut dihapus.

### 12 Des 2026

- **Landing page publik di `/`** (di luar charter awal; **perlu persetujuan change request dari PM**). Sebelumnya `/` langsung mengalihkan ke `/kamar`. Daftar kamar tetap di `/kamar` (Deliverable 3.2).

Setiap perubahan status task atau dokumen proyek dicatat di sini, terbaru di atas.

### 10 Des 2026 (11)

- **Jenis kelamin pasangan sekamar** (perluasan CR-02). Kolom `pasanganJenisKelamin`, migrasi `20261210150000_jenis_kelamin_pasangan`; wajib jika "Tinggal bersama pasangan" dicentang, dikosongkan saat pasangan dihapus.
  - Scan KTP pasangan memilihnya otomatis dengan aturan yang sama seperti penghuni (pilihan admin tidak ditimpa).
  - Tampil di detail penghuni dan profil; peringatan "belum diisi" di detail penghuni juga mencakup pasangan.

### 10 Des 2026 (10)

- **Form catat dan ubah transaksi ditata ulang** (`/admin/keuangan/baru`, `/admin/keuangan/[id]/ubah`).
  - Jenis (Pengeluaran lebih dulu, lalu Pemasukan) dipilih sebelum kategori; kategori tampil sebagai tombol pilihan sesuai jenis, bukan dropdown bertingkat. Ganti jenis mengosongkan kategori yang tidak cocok.
  - Kolom nominal berawalan "Rp" dan menampilkan hasil bacanya ("Terbaca Rp150.000").
  - Ringkasan sebelum simpan, dengan tanda dan warna yang sama seperti di daftar transaksi: "Pengeluaran Servis AC, 10 Desember 2026 −Rp150.000".
  - Komponen `PilihanTombol` dipindah ke `components/ui` dan dipakai juga oleh form penghuni.

### 10 Des 2026 (9)

- **Antrean verifikasi bukti bayar ditata ulang** (`/admin/pembayaran`, hanya Pemilik).
  - Bukti yang paling lama menunggu tampil besar (struk utuh, tidak terpotong) di samping nominal tagihan, supaya nominal dan nama pengirim bisa dicocokkan tanpa membuka foto. Tombol utamanya "Terima pembayaran" dan "Tolak bukti".
  - Bukti lain di daftar ringkas "Berikutnya", semua tombolnya sekunder. Sebelumnya tiap kartu sama besar dan hanya kartu pertama yang tombolnya berwarna.
  - Penanda "Dikirim N hari lewat jatuh tempo" jika bukti dikirim setelah jatuh tempo (hari kalender WIB).
  - `GaleriFoto` mendapat opsi `muat="contain"` untuk dokumen.

### 10 Des 2026 (8)

- **Dokumentasi disesuaikan dengan CR-01: booking lewat WhatsApp, tanpa DP** (keputusan tim, menunggu persetujuan sponsor).
  - PRD: catatan CR-01 di ringkasan, tujuan, pemangku kepentingan, hak akses, modul 3.3 (FR-BKG-W1 sampai W5 dan AC pengganti), alur 8.1, BR-03, BR-06, data Booking, Q1/Q3/Q4/Q5/Q8, glosarium; daftar change request baru di §19.1. Teks asal charter dipertahankan.
  - TASKS: matriks hak akses, aturan status kamar, entitas `Booking`, modul 1.4.1 diganti rincian CR-01 (sudah terbangun: tombol WhatsApp, status Terbooking manual, pendaftaran satu langkah), butir DP di 1.3.3, 1.4.6, 1.4.8, 1.4.9, §8, dan §9.
  - DESIGN, ATURAN-KODE, STRUKTUR-FOLDER, README: contoh dan rujukan booking disesuaikan.
  - Sisa setelah CR disetujui: migrasi penghapusan tabel `Booking` beserta relasinya.

### 10 Des 2026 (7)

- **Jenis kelamin penghuni, dibaca dari KTP** (perluasan CR-02, menunggu persetujuan sponsor).
  - Skema: enum `JenisKelamin` (`LAKI_LAKI`, `PEREMPUAN`) dan kolom `Penghuni.jenisKelamin`, migrasi `20261210120000_jenis_kelamin_penghuni`. Kolom boleh kosong di database hanya untuk penghuni yang didaftarkan sebelumnya; form tambah dan ubah mewajibkannya.
  - Form penghuni: pilihan "Jenis kelamin" di bagian Kontak dan identitas. Scan KTP memilihnya otomatis dari baris "Jenis Kelamin" (toleran salah baca seperti "PEREMPUA N", "LAKHLAKI"; KTP WNA "MALE"/"FEMALE"). Pilihan yang sudah dibuat admin atau sudah tersimpan tidak ditimpa. KTM umumnya tidak mencantumkannya, jadi pesan scan meminta isi manual.
  - Tanpa label "Jenis Kelamin" yang terbaca, hanya kata LAKI-LAKI atau PEREMPUAN yang terbaca utuh yang dipakai; selebihnya dibiarkan kosong, bukan ditebak.
  - Ditampilkan di detail penghuni (bagian "Data diri dan kontak", "Belum diisi" untuk data lama) dan di profil penghuni.
  - Penghuni lama: detail penghuni aktif menampilkan peringatan "Jenis kelamin penghuni ini belum diisi" dengan tautan ke Ubah data.

### 10 Des 2026 (6)

- **Pengingat tagihan H-3 (1.4.3.1 dan 1.4.3.2)**, kanal **in-app** sesuai keputusan tim.
  - Endpoint `POST /api/cron/pengingat-tagihan` dilindungi `CRON_SECRET` (env baru, opsional di lokal). Tanpa kunci atau kunci salah: 401; kunci belum diisi: 503.
  - Job (`src/server/jobs/pengingat-tagihan.ts`) mencari tagihan `BELUM_BAYAR` yang belum diingatkan dengan jatuh tempo hari ini sampai H+3 (WIB). Normalnya tertangkap tepat di H-3; jika job sempat tidak jalan, pengingat tetap dikirim sebelum jatuh tempo.
  - Tidak dobel: `pengingatTerkirimPada` diisi dengan syarat masih kosong, dalam satu transaksi dengan pembuatan notifikasi `PENGINGAT_TAGIHAN`. Satu tagihan gagal tidak menghentikan yang lain.
  - Beranda penghuni menampilkan pengingat yang belum ditutup (maks. 3) dengan tombol "Buka tagihan" dan "Tutup pengingat". Pengingat otomatis tertutup saat bukti bayar tagihan itu diunggah.
  - Yang perlu dipasang saat deploy (1.6.2): isi `CRON_SECRET` dan pasang crontab harian (README bagian Produksi).
  - Sisa: 1.4.3.3 verifikasi pengiriman H-3 di server (UAT).

### 10 Des 2026 (5)

- **Profil penghuni dilengkapi** (DESIGN.md §7: "data diri yang boleh dilihat"). Sebelumnya hanya nama, email, dan form ganti password.
  - Menampilkan kamar dan sewa (nomor, tipe, ukuran, sewa per bulan, tanggal masuk, jatuh tempo), data diri (nama, email login, nomor HP, jenis identitas tersimpan tanpa fotonya), pasangan sekamar jika ada, dan kontak darurat. Nomor kamar tampil sebagai pelat di kepala halaman.
  - Data hanya bisa dibaca, karena diisi pengelola. Tombol "Minta perbaikan lewat WhatsApp" membuka chat ke nomor pengelola (WA_PENGELOLA) dengan nama dan kamar penghuni sudah tertulis.
  - Ganti password dilipat dalam baris "Akun" bersama tombol Keluar.
  - Izin baru `penghuni: read-own` hanya untuk role Penghuni; query `ambilProfilSaya` mengambil data berdasarkan ID sesi dan tidak pernah memilih path foto identitas.

### 10 Des 2026 (4)

- **Scan KTP/KTM dengan OCR di form penghuni** (di luar charter awal, dikerjakan dulu; **menunggu persetujuan change request dari PM**).
  - Saat foto identitas dipilih (JPG/PNG/WebP), browser admin membaca tulisan di kartu dengan tesseract.js (model bahasa Indonesia). Foto tidak dikirim ke layanan luar; mesin OCR dan model bahasa disalin ke `public/ocr` oleh `scripts/salin-ocr.mjs` (otomatis sebelum `dev` dan `build`, tidak di-commit).
  - Jenis kartu dikenali dari isinya: KTP dari tulisan "KARTU TANDA PENDUDUK", atau "PROVINSI" + NIK, atau label kolom KTP; KTM dari nama perguruan tinggi (UNIVERSITAS, INSTITUT, POLITEKNIK, SEKOLAH TINGGI, AKADEMI). Pilihan jenis identitas ikut disesuaikan.
  - Nama diambil dari baris "Nama" (toleran salah baca OCR), atau baris di bawah NIK (KTP) / di dekat NIM (KTM), lalu diisikan ke Nama lengkap. Nama yang sudah diketik admin tidak ditimpa. KTP pasangan juga dibaca untuk mengisi nama pasangan.
  - OCR tidak selalu benar: hasil hanya isian awal dan admin diminta mencocokkan dengan kartu. Kartu yang tidak dikenali hanya diberi peringatan; data tetap bisa diisi manual dan disimpan. PDF tidak dipindai.
  - CSP `script-src` ditambah `'wasm-unsafe-eval'` untuk WebAssembly mesin OCR.
  - Dependensi baru: `tesseract.js` 7 dan `@tesseract.js-data/ind` (bundel di browser hanya dimuat saat scan pertama).
  - Foto diolah sebelum dibaca: diseragamkan ke 1800 px, abu-abu, kontras diregangkan supaya motif latar KTP memutih. Dibaca sampai 4 kali dengan mode tata letak berbeda, berhenti begitu jenis dan nama didapat. Parser tahan sampah di depan label, tanda kutip sebagai pemisah, dan "!" yang terbaca untuk huruf I (dari uji foto KTP berlatar biru bermotif yang awalnya gagal).
  - Perlu diuji dengan foto KTP/KTM asli oleh tim (tanpa menyimpan fotonya ke repo); pengujian otomatis memakai teks dan gambar kartu fiktif.

### 10 Des 2026 (3)

- **Form penghuni (daftarkan dan ubah) dibuat lebar untuk desktop**: tiap bagian jadi satu baris, judul dan keterangan di kiri (15rem) dan isian di kanan dalam grid 2 kolom (kontak darurat 3 kolom mulai `xl`). Batas `max-w-2xl` di halaman Daftarkan dan Ubah penghuni dilepas. Tombol Simpan di kanan bawah. Di HP tetap satu kolom.

### 10 Des 2026 (2)

- **Aturan hunian** (dari tim): satu kamar boleh diisi 2 orang hanya jika suami-istri; selain itu 1 orang per kamar, bebas siapa saja asal terdata. Harga sewa sama berapa pun penghuninya. Bukti nikah cukup diperiksa langsung, tidak diunggah.
  - Kolom baru di `penghuni`: `pasanganNama`, `pasanganNoHp`, `pasanganFotoIdentitasPath` (migrasi `20261210090000_pasangan_penghuni`, dengan CHECK agar nama dan KTP pasangan selalu diisi bersamaan).
  - Pasangan tidak punya akun sendiri. Tagihan, komplain, dan pengumuman tetap lewat akun penghuni utama (1 kamar 1 akun, 2 KTP).
  - Form penghuni punya bagian "Tinggal bersama pasangan (suami/istri)": nama, nomor HP, dan KTP pasangan, semuanya wajib. Saat diubah, KTP lama tetap dipakai jika tidak diganti; melepas centang menghapus data dan file KTP pasangan.
  - KTP pasangan disimpan privat dan hanya bisa dibuka Pemilik (route `/api/files` mengenali kedua kolom KTP). Hapus penghuni ikut menghapus kedua file KTP.
  - Detail penghuni menampilkan bagian "Pasangan sekamar" dan dua KTP; daftar penghuni menulis "bersama [nama pasangan]".
- **Pendaftaran penghuni dalam satu langkah** (alur: deal lewat WhatsApp, lalu Pemilik mendaftarkan).
  - "Daftarkan penghuni" membuat akun login dan data hunian sekaligus: nama, email, password awal, kamar, tanggal masuk, nomor HP, identitas, dan kontak darurat. Setelah berhasil, data login tampil sekali untuk diteruskan ke penghuni.
  - Semua isian wajib, termasuk hubungan kontak darurat (sebelumnya opsional).
  - Urutan di server: cek kamar, simpan KTP, buat akun, lalu tempati kamar + simpan data dalam satu transaksi. Jika gagal di tengah, akun dibatalkan (`auth.api.removeUser`) dan file KTP dihapus.
  - Menu Akun Pengguna kini hanya membuat akun Penjaga; Server Action `buatAkun` menolak role penghuni. Banner akun penghuni tanpa data tetap ada sebagai jaring pengaman jika pembatalan akun gagal.
  - Pembuatan akun dipindah ke `src/features/auth/server/akun.ts` (`buatAkunLogin`, `batalkanAkunLogin`), bukan file "use server", agar tidak bisa dipanggil langsung dari browser. `InfoLoginSalin` dan `PasswordBaruField` dipindah ke `src/components/shared/` karena dipakai dua modul.
  - Test: `tests/unit/aturan-kamar-penghuni.test.ts` (pendaftaran, pasangan, hapus), `tests/unit/pengguna.test.ts` (baru), `tests/unit/akses-file.test.ts`, `tests/unit/validasi.test.ts`.

### 10 Des 2026

- **Daftar kamar publik** (`/kamar`) ditata seperti katalog toko online.
  - Kartu kamar jadi kartu produk: seluruh kartu bisa diklik, tanpa tombol "Lihat kamar". Isinya foto 4:3 dengan pelat nomor dan jumlah foto, tipe, ukuran dan luas, chip fasilitas (3 pertama + "lainnya"), dan harga di dasar kartu.
  - Dua kolom kartu sejak HP, tiga kolom di layar lebar.
  - Pilihan urutan: Nomor kamar, Harga termurah, Harga termahal (`?urutan=`), tersimpan di URL bersama filter tipe dan halaman.
  - Keterangan jumlah hasil "Menampilkan 1 sampai 12 dari 31 kamar".
- DESIGN.md §6.4 dan tabel breakpoint diperbarui sesuai kartu baru.

### 9 Des 2026 (16)

- **Pemesanan kamar lewat WhatsApp** (keputusan tim: pemesanan tidak lewat aplikasi, tetapi lewat chat WhatsApp ke pengelola).
  - Halaman detail kamar punya tombol "Pesan lewat WhatsApp" yang membuka `wa.me` dengan pesan siap kirim. Pesan berisi nomor dan tipe kamar, harga per bulan, ukuran (jika diisi), link halaman kamar, serta isian Nama dan Rencana mulai tinggal.
  - Kamar yang sudah dipesan atau terisi mendapat tombol sekunder "Tanya ketersediaan lewat WhatsApp" dengan pesan menanyakan kapan kamar kosong lagi.
  - Nomor diatur lewat env `WA_PENGELOLA` (opsional, ditulis bebas: `0812...`, `+62 812...`). Nomor yang tidak sah membuat aplikasi gagal start. Jika kosong, tombol tidak tampil.
  - Helper: `src/lib/whatsapp.ts` (`rapikanNomorWa`, `linkWa`) dan `src/features/kamar/pesan-wa.ts` (`pesanWaKamar`). Test: `tests/unit/whatsapp.test.ts`.
- Dampak ke WBS 1.4.1 (Booking online) perlu dicatat di dokumen proyek oleh PM: alur booking di aplikasi digantikan link WhatsApp.

### 9 Des 2026 (15)

- **Detail kamar publik** (`/kamar/[slug]`) ditata seperti halaman produk:
  - jejak halaman di atas;
  - foto di kiri dan ringkasan di kanan yang ikut menempel saat digulir di layar lebar. Ringkasan berisi pelat nomor, status, tipe, harga per bulan, kotak Tipe/Ukuran/Luas, dan kotak ketersediaan sesuai status;
  - daftar fasilitas bertanda centang dua kolom, lalu bagian "Tentang kamar ini";
  - bagian "Kamar kosong lainnya" berisi maksimal 3 kamar kosong, diutamakan yang tipenya sama (query `ambilKamarKosongLain`).
- Kartu kamar dipindah ke komponen `KartuKamar` agar dipakai bersama oleh `/kamar` dan detail kamar.
- Tombol pesan belum ada. Halaman tetap menampilkan "Pemesanan kamar lewat aplikasi segera hadir." sampai 1.4.1 dikerjakan (menunggu jawaban PM).

### 9 Des 2026 (14)

- **Ukuran kamar**: kolom baru `panjangCm` dan `lebarCm` di tabel `kamar` (migrasi `20261209200000_tambah_ukuran_kamar`, boleh kosong agar kamar lama tetap sah).
  - Form tambah/ubah kamar punya isian Panjang dan Lebar dalam meter (menerima "3", "3,5", "3.5", "3,5 m"), dengan pratinjau luas lantai. Opsional, tetapi harus diisi berpasangan; tiap sisi 1 sampai 20 meter, maksimal dua angka desimal.
  - Ukuran tampil sebagai "3 × 3,5 m (10,5 m²)" di daftar dan detail kamar admin serta di kartu dan detail kamar publik.
  - Migrasi dibuat dengan `prisma migrate diff` lalu `db:deploy`, karena user database lokal tidak punya izin membuat shadow database untuk `db:migrate`.
  - Unit test validasi ukuran di `tests/unit/validasi.test.ts`.

### 9 Des 2026 (13)

- **Paginasi daftar** (`?halaman=n`, data diambil per halaman dari database):
  - Katalog kamar publik `/kamar`: 12 kartu kamar kosong per halaman, tetap bisa disaring tipe. Jumlah kamar kosong dan daftar "Kamar lainnya" dihitung terpisah dari halaman.
  - Admin: Kamar, Penghuni, dan Akun Pengguna 20 baris per halaman. Ganti filter kembali ke halaman 1.
  - Halaman di luar jangkauan dipindah ke halaman terakhir. Riwayat pembayaran memakai komponen `Paginasi` yang sama.
  - Helper `src/lib/halaman.ts` (`uraiHalaman`, `potongHalaman`) dan komponen `src/components/ui/Paginasi.tsx`. Unit test baru: `tests/unit/halaman.test.ts`.

### 9 Des 2026 (12)

- **Restyle halaman lama ke DESIGN.md** (tanpa perubahan perilaku atau data):
  - Admin Kamar (daftar, detail, tambah, form, foto, ubah status, hapus), Penghuni (daftar, detail, tambah, ubah, form, aksi), Akun Pengguna (daftar, buat akun, aksi, info login): judul Fraunces, kartu dan tabel bertoken, filter memakai `FilterSegmen`, nomor kamar memakai pelat, status akun memakai chip, tautan "Kembali ke ..." setinggi 44 px.
  - Unggah foto kamar dan foto identitas memakai kotak unggah bertepi putus-putus (DESIGN.md §6.2) yang menampilkan nama file terpilih.
  - Tombol aksi di kartu HP (status kamar, hapus foto, reset password, nonaktifkan akun, salin info login) setinggi 44 px; ukuran 36 px hanya di tabel layar lebar.
  - Publik: header memakai nama kos (Fraunces, brand). `/kamar` mengikuti §6.4: judul jumlah kamar kosong, filter tipe (Semua tipe, AC, Non-AC), kartu hanya untuk kamar kosong dengan pelat di foto dan tombol "Lihat kamar ...", kamar terbooking dan terisi disebut di "Kamar lainnya". Detail kamar memakai pelat besar dan chip fasilitas.
  - Login dan halaman akses ditolak memakai gaya judul dan kartu yang sama.
  - Gaya tautan bersama di `src/components/ui/tautan.ts`.

### 9 Des 2026 (11)

- **Halaman Akun saya (`/admin/akun`) mengikuti DESIGN.md**: nama, peran, dan email ditampilkan sebagai kartu; form ganti password memakai token warna (keterangan dan pesan berhasil), kotak centang "Tampilkan password" dan tautan "Ganti password" di menu bawah kini setinggi 44px. Form yang sama di `/penghuni/profil` ikut berubah.

### 9 Des 2026 (10)

- **Halaman panel pengelola dilebarkan penuh**: batas lebar dihapus di halaman daftar dan detail (dashboard, kamar, penghuni, pembayaran, komplain, pengumuman, keuangan, laporan, akun pengguna) dan di tampilan memuat. Halaman yang isinya hanya form (tambah atau ubah kamar, penghuni, transaksi, akun, ganti password) dan form tulis pengumuman tetap sempit agar kolom isian mudah dibaca.

### 9 Des 2026 (9)

- **Laporan keuangan 1.4.7 dibuat** (1.4.7.1 dan 1.4.7.2 selesai, verifikasi 1.4.7.3 belum) di `/admin/laporan` (menu Laporan Bulanan aktif, hanya Pemilik):
  - Isi per bulan: pemasukan dipecah sewa, deposit/DP, dan lain (menurut kode kategori `SEWA` dan `DEPOSIT`), total pengeluaran, selisih, pengeluaran per kategori, daftar penunggak, dan riwayat transaksi.
  - Pilih bulan lewat form bulan dan tahun (lima tahun terakhir) atau tautan bulan sebelumnya dan berikutnya.
  - Penunggak = tagihan belum lunas sampai bulan yang dipilih, termasuk bulan yang lebih lama dan penghuni yang sudah keluar, menurut status saat laporan dibuka. Ini asumsi; jika penunggak harus dihitung per tanggal akhir bulan, perlu dibahas.
  - Unduh PDF (A4) dan Excel (.xlsx, empat lembar) lewat `/admin/laporan/unduh`: wajib izin `laporan: read, export`, parameter divalidasi, batas 30 unduhan per 10 menit per akun, `Cache-Control: no-store`.
  - Dependensi baru (disetujui user, ATURAN-KODE §200): `exceljs` dan `pdfkit`, plus `@types/pdfkit`. Keduanya didaftarkan di `serverExternalPackages` (`next.config.ts`) agar berkas font pdfkit tidak rusak saat dibundel. Temuan `npm audit` pada dependensi exceljs tidak terpakai karena aplikasi hanya menulis xlsx, tidak membaca berkas unggahan.
  - PDF memakai font standar Helvetica; huruf di luar Latin (mis. emoji) di nama atau keterangan diganti "?".
  - Unit test baru: `tests/unit/laporan.test.ts`.

### 9 Des 2026 (8)

- **Pencatatan keuangan 1.4.6.2 dibuat** di `/admin/keuangan` (menu Pemasukan & Pengeluaran aktif, hanya Pemilik):
  - Daftar transaksi per bulan (tabel di layar lebar, kartu di HP) dengan total pemasukan, pengeluaran, dan selisih. Transaksi otomatis dari pembayaran ditandai "Otomatis".
  - Catat, ubah, dan hapus transaksi manual. Jenis transaksi diambil dari kategorinya, pencatat dari sesi. Nominal menerima "1.500.000" atau "Rp 1.500.000"; tanggal tidak boleh setelah hari ini.
  - Asumsi: kategori sistem Sewa Bulanan tidak bisa dipilih manual (agar tidak terhitung dua kali di laporan); Deposit/DP dicatat manual sejak 20 Des 2026 karena booking lewat WhatsApp tidak punya sumber otomatis; transaksi otomatis tidak bisa diubah atau dihapus (ubah/hapus bersyarat `pembayaranId` dan `bookingId` kosong).
  - Kategori yang dipakai masih contoh dari `prisma/seed.ts`. Daftar final menunggu Q7.
  - Unit test baru: `tests/unit/keuangan.test.ts`.

### 9 Des 2026 (7)

- **Modul Pengumuman 1.4.5 dibuat** (1.4.5.1 dan 1.4.5.2 selesai, verifikasi 1.4.5.3 belum):
  - `/admin/pengumuman` (Pemilik dan Penjaga): form tulis (judul 5 sampai 100 karakter, isi 10 sampai 2000 karakter, baris baru dipertahankan) dan daftar yang sudah diterbitkan beserta penulisnya. Menu Pengumuman aktif.
  - Penghuni: bagian "Pengumuman" di beranda (2 terbaru, sesuai Figma) dan `/penghuni/pengumuman` untuk semua pengumuman.
  - Keamanan: `requirePermission`, penulis diambil dari sesi, isi ditampilkan sebagai teks biasa, batas 20 pengumuman per jam per akun.
  - Belum ada ubah atau hapus pengumuman, karena tidak ada di kebutuhan dan matriks izin §1 hanya punya `create` dan `read`. Pengiriman lewat kanal notifikasi menunggu 1.4.3.
  - Unit test baru: `tests/unit/pengumuman.test.ts`.

### 9 Des 2026 (6)

- **Dashboard Kamar 1.4.8 dibuat** (1.4.8.1 dan 1.4.8.2 selesai, verifikasi 1.4.8.3 belum) di `/admin/dashboard`, halaman pertama Pemilik dan Penjaga setelah login:
  - Ringkasan bulan berjalan: jumlah kamar, kosong, terbooking, terisi.
  - Panel "Perlu tindakan" (DESIGN.md §6.6), satu baris per jenis pekerjaan, yang paling lama menunggu di atas: bukti bayar menunggu verifikasi (hanya Pemilik), komplain belum ditanggapi (status Diterima), tagihan lewat jatuh tempo (semua bulan, dibuka di bulan yang paling lama). Baris booking menyusul bersama modul 1.4.1.
  - Ubin semua kamar (DESIGN.md §6.5) dengan legenda: pelat nomor, tipe, status, nama penghuni, status bayar bulan ini, dan tepi merah plus teks "Komplain aktif". Klik ubin membuka detail kamar dan penghuni; foto KTP/KTM hanya untuk Pemilik.
  - Status bayar di ubin: Lunas, Menunggu verifikasi, Belum bayar (ditandai jika lewat jatuh tempo), Tagihan belum diterbitkan, atau Mulai ditagih bulan depan (penghuni baru masuk setelah jatuh tempo).
  - Aksi kamar, penghuni, dan pembayaran kini ikut menyegarkan dashboard. Fungsi `ambilKamarDenganKomplainAktif` dihapus karena penandanya sudah diambil di query dashboard.
  - Unit test baru: `tests/unit/dashboard.test.ts`.

### 9 Des 2026 (5)

- Foto dibuka di popup, tidak lagi lewat tautan ke tab baru: foto komplain, bukti bayar (antrean verifikasi, riwayat admin, tagihan penghuni), foto KTP/KTM di detail penghuni, dan foto kamar publik. Popup bisa digeser antarfoto (tombol atau panah kiri/kanan) dan ditutup dengan Escape. PDF diunduh lewat tombol. Komponen bersama: `src/components/shared/LihatFoto.tsx`; `Dialog` mendapat ukuran `lebar`.

### 9 Des 2026 (4)

- **Modul Komplain 1.4.4 dibuat** (1.4.4.1 dan 1.4.4.2 selesai, verifikasi 1.4.4.3 belum):
  - Halaman: `/penghuni/komplain` (daftar), `/penghuni/komplain/baru`, `/penghuni/komplain/[id]` (detail + riwayat), bagian "Komplain saya" di beranda, `/admin/komplain` (filter Aktif/Selesai, yang paling lama menunggu di atas), `/admin/komplain/[id]` (ubah status + catatan). Menu Komplain aktif di admin dan tab penghuni.
  - Keamanan: semua aksi `requirePermission`; kamar komplain diambil dari data hunian di server; penghuni hanya bisa membaca komplain dan foto buatannya (selain itu 404); foto dicek dari isi file, maks 3 per komplain, disimpan privat dan dihapus jika penyimpanan data gagal; batas 10 komplain per jam per akun; ubah status bersyarat status lama.
  - Foto diperkecil di browser (sisi terpanjang 1600 px, JPEG) agar muat di batas body Server Action 6 MB; metadata lokasi GPS ikut terbuang.
  - Komponen baru `FilterSegmen` (DESIGN.md §6.7). Fungsi `ambilKamarDenganKomplainAktif` disiapkan untuk dashboard 1.4.8.
  - Asumsi (PRD Q10, Q13, Q16): komplain umum hanya dibuat penghuni (sesuai matriks §1); komplain umum memakai status dan foto yang sama dengan komplain kamar; status hanya boleh maju; "komplain aktif" = belum `SELESAI`.
  - Unit test baru: `tests/unit/komplain.test.ts`, aturan akses foto komplain di `akses-file.test.ts`.
- `/admin/penghuni` menampilkan akun role penghuni yang sudah bisa login tetapi belum punya data hunian, dengan tautan "Lengkapi data ..." yang langsung memilih akunnya di form Tambah penghuni (hanya Pemilik).

### 9 Des 2026 (3)

- **URL kamar memakai slug, bukan ID**: `/kamar/a3` dan `/admin/kamar/a3`, bukan `/kamar/cmxf...`.
  - Kolom baru `kamar.slug` (unik, wajib), dibuat dari nomor kamar oleh `features/kamar/slug.ts`. Huruf besar/kecil, spasi, dan tanda baca tidak membedakan slug, jadi nomor "A 3" ditolak jika sudah ada "A-3".
  - Migrasi `20261209120000_kamar_slug` mengisi slug kamar yang sudah ada; slug yang bentrok atau kosong diberi akhiran id.
  - Nomor kamar diubah → slug ikut berubah, admin diarahkan ke alamat baru dengan pemberitahuan bahwa link lama tidak berlaku.
  - Parameter URL yang bukan bentuk slug langsung 404 tanpa query. `/kamar/A3` diarahkan ke `/kamar/a3`.
  - Unit test baru: `tests/unit/slug-kamar.test.ts`.

### 9 Des 2026 (2)

- **Desain Opsi A diterapkan ke kode** (DESIGN.md §13): token warna di `globals.css` (skala `neutral` Tailwind diganti nada krem agar halaman lama ikut), font Plus Jakarta Sans + Fraunces, Button/Input/Select/Textarea/Dialog baru, komponen `Chip` dan `PelatKamar`, shell admin dengan nama "Zanjabila Kos", shell penghuni dengan navigasi bawah (Beranda, Tagihan, Profil).
- **Modul Pembayaran 1.4.2 dibuat** (1.4.2.1 dan 1.4.2.2 selesai, verifikasi 1.4.2.3 belum):
  - Izin baru di `permissions.ts`: `tagihan.create` (terbitkan, Pemilik) dan `tagihan.read-riwayat` (riwayat + bukti, Pemilik).
  - Halaman: `/admin/pembayaran`, `/admin/pembayaran/riwayat`, `/penghuni/tagihan`; `/penghuni/beranda` menampilkan kartu tagihan; `/penghuni/profil` masuk shell penghuni + tombol keluar.
  - `/api/files` melayani `privat/bukti-bayar` untuk Pemilik dan penghuni pemilik tagihannya. Penjaga tidak (asumsi Q2).
  - Keamanan: semua aksi `requirePermission`, tagihan dibatasi `userId` sesi (IDOR), ubah status bersyarat status lama (cegah dobel kirim dan dobel pemasukan), upload dicek isi file + rate limit, file dihapus jika transaksi gagal.
  - Asumsi baru: bulan pertama ditagih seperti bulan lain (Q5), tagihan diterbitkan manual oleh Pemilik sampai cron 1.4.3 dibuat.
- Unit test baru: `tests/unit/pembayaran.test.ts` (periode WIB, validasi, aksi unggah/terima/tolak/terbitkan, IDOR, bentrok) dan aturan akses bukti bayar di `akses-file.test.ts`.

### 9 Des 2026

- Tambah `PRD.md`: kebutuhan produk lengkap dari Project Charter (tujuan, peran dan hak akses, kebutuhan fungsional per modul, aturan bisnis BR-01 s.d. BR-18, NFR, milestone, risiko, pertanyaan terbuka Q1–Q16, catatan ketidakkonsistenan charter).
- Tambah `DESIGN.md`: arah visual Opsi A dari Figma (token warna dan kontras, tipografi, komponen, daftar layar, aksesibilitas). Belum diterapkan ke kode, lihat checklist §13 di `DESIGN.md`.
- Status task dicocokkan dengan isi repo:
  - Dicentang: 1.3.1.1 struktur folder, 1.3.1.2 Dockerfile + docker-compose + CI, induk 1.3.2.1 (semua sub-task sudah selesai), induk 1.3.3.2 (semua sub-task sudah selesai).
  - Diberi keterangan, tetap belum dicentang: repo GitHub (branch `dev` dan aturan PR belum ada), Prettier (belum dipasang), guard `requirePermission` (fase 1 lengkap, fase 2 menyusul).
  - §0 dan §8: penyimpanan file tidak lagi tercatat "belum ditentukan"; aturan `/api/files` untuk KTP/KTM diperbarui.
