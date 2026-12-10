# KOSMAN

Sistem manajemen kos berbasis web untuk Zanjabila Kos. Menggantikan pencatatan manual untuk data kamar, penghuni, tagihan bulanan, komplain, pengumuman, dan keuangan, dengan laporan bulanan yang bisa diunduh.

Proyek Kelompok 3, Manajemen Proyek, Teknik Informatika UNESA 2026.

## Dokumen

| Dokumen | Isi |
|---|---|
| [PRD.md](PRD.md) | Kebutuhan produk, diturunkan dari Project Charter |
| [TASKS.md](TASKS.md) | Daftar task (WBS), acceptance criteria, pertanyaan terbuka, catatan perubahan |
| [docs/ATURAN-KODE.md](docs/ATURAN-KODE.md) | **Wajib dibaca sebelum menulis kode:** keamanan, data pribadi, Prisma, pola Server Action, format commit |
| [docs/STRUKTUR-FOLDER.md](docs/STRUKTUR-FOLDER.md) | Letak file dan arah import antar modul |
| [DESIGN.md](DESIGN.md) | Arah visual: warna, tipografi, komponen |

## Pengguna

Ada tiga peran. Akun dibuat oleh Pemilik dari dalam aplikasi; tidak ada pendaftaran mandiri.

| Peran | Masuk ke | Bisa |
|---|---|---|
| Pemilik | `/admin` | Semua: kamar, penghuni (termasuk foto KTP), verifikasi pembayaran, keuangan, laporan, akun pengguna |
| Penjaga Kos | `/admin` | Ubah status kamar, lihat penghuni dan tagihan, tangani komplain, tulis pengumuman |
| Penghuni | `/penghuni` | Lihat dan bayar tagihan (unggah bukti transfer), buat komplain, baca pengumuman |

Pengunjung tanpa akun bisa melihat katalog kamar di `/kamar`. Matriks izin lengkap ada di [src/config/permissions.ts](src/config/permissions.ts) dan TASKS.md §1.

## Modul

| Modul | Halaman | Status |
|---|---|---|
| Login dan akun pengguna | `/login`, `/admin/pengguna`, `/admin/akun` | Dibuat |
| Data kamar dan katalog publik | `/admin/kamar`, `/kamar` | Dibuat |
| Data penghuni | `/admin/penghuni` | Dibuat |
| Tagihan dan pembayaran | `/admin/pembayaran`, `/penghuni/tagihan` | Dibuat |
| Komplain | `/admin/komplain`, `/penghuni/komplain` | Dibuat |
| Pengumuman | `/admin/pengumuman`, `/penghuni/pengumuman` | Dibuat |
| Pemasukan dan pengeluaran | `/admin/keuangan` | Dibuat |
| Laporan bulanan (PDF dan Excel) | `/admin/laporan` | Dibuat |
| Dashboard kamar | `/admin/dashboard` | Dibuat |
| Booking lewat WhatsApp (CR-01, menunggu persetujuan sponsor) | tombol di `/kamar/[slug]`, status Terbooking di `/admin/kamar` | Dibuat |
| Pengingat tagihan H-3 (in-app) | beranda `/penghuni`, cron `/api/cron/pengingat-tagihan` | Dibuat |

"Dibuat" berarti kode sudah ada; verifikasi terhadap acceptance criteria dicatat per task di [TASKS.md](TASKS.md).

## Teknologi

- **Aplikasi:** Next.js 15 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4
- **Data:** PostgreSQL 16, Prisma 6
- **Login:** Better Auth (email dan password, dengan batas percobaan)
- **Validasi:** zod
- **Ekspor laporan:** pdfkit dan exceljs
- **Test:** Vitest (unit test tanpa database)

File unggahan (foto kamar, KTP, bukti transfer, foto komplain) disimpan di disk, bukan di database. Yang privat hanya bisa dibuka lewat `/api/files/...` setelah izinnya dicek.

## Menjalankan di Lokal

Butuh Node.js 22 atau lebih baru, dan Docker Desktop (atau PostgreSQL yang sudah terpasang).

```bash
# 1. Install dependency (otomatis menjalankan prisma generate)
npm install

# 2. Siapkan env, lalu isi nilainya (lihat tabel di bawah)
cp .env.example .env

# 3. Jalankan PostgreSQL di Docker (port 5432)
npm run db:up

# 4. Buat tabel dari migrasi
npm run db:migrate

# 5. Buat akun Pemilik pertama dan kategori keuangan contoh
npm run db:seed

# 6. Jalankan aplikasi di http://localhost:3000
npm run dev
```

Masuk sebagai Pemilik memakai `SEED_PEMILIK_EMAIL` dan `SEED_PEMILIK_PASSWORD` dari `.env`. Akun Penjaga Kos dan Penghuni lalu dibuat dari menu Akun Pengguna dan Penghuni.

Pembukaan halaman pertama kali di mode dev terasa lambat karena halaman dikompilasi saat diminta. Pembukaan berikutnya cepat.

### Variabel lingkungan

Penjelasan tiap nilai ada di [.env.example](.env.example). File `.env` berisi rahasia: jangan di-commit dan jangan dibagikan.

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL` | Koneksi PostgreSQL. Nilai contoh cocok dengan `docker-compose.yml` |
| `BETTER_AUTH_SECRET` | Kunci sesi login, string acak minimal 32 karakter (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | Alamat aplikasi, mis. `http://localhost:3000` |
| `UPLOAD_DIR` | Folder file unggahan. Di produksi pakai path absolut di luar folder aplikasi |
| `WA_PENGELOLA` | Nomor WhatsApp pengelola untuk tombol "Pesan lewat WhatsApp" di halaman kamar. Opsional; kosong berarti tombol tidak tampil |
| `CRON_SECRET` | Kunci endpoint penjadwal `/api/cron/pengingat-tagihan`, minimal 32 karakter (`openssl rand -base64 32`). Opsional di lokal; wajib di produksi agar pengingat tagihan H-3 berjalan |
| `SEED_PEMILIK_NAME`, `SEED_PEMILIK_EMAIL`, `SEED_PEMILIK_PASSWORD` | Akun Pemilik pertama yang dibuat `npm run db:seed` |

### Data uji

Pakai data karangan saja. Data penghuni asli (nama, nomor HP, foto KTP) tidak boleh masuk ke repo, ke database lokal, atau ke tangkapan layar yang dibagikan.

## Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development |
| `npm run build` | Build produksi |
| `npm start` | Jalankan hasil build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm test` | Unit test (Vitest), tanpa database |
| `npm run test:watch` | Unit test, jalan ulang otomatis saat file berubah |
| `npm run db:up` | Jalankan PostgreSQL di Docker |
| `npm run db:migrate` | Buat atau jalankan migrasi setelah mengubah `prisma/schema.prisma` |
| `npm run db:deploy` | Jalankan migrasi di server produksi |
| `npm run db:seed` | Isi data awal |
| `npm run db:studio` | Lihat isi database di browser |
| `npm run db:reset` | Hapus semua data, jalankan ulang migrasi dan seed |

Sebelum commit, jalankan `npm run typecheck`, `npm run lint`, dan `npm test`. Checklist lengkapnya ada di ATURAN-KODE §12.

## Struktur Singkat

```
src/
  app/          halaman dan route (grup: (public), (auth), (admin), (penghuni))
  features/     satu folder per modul: components/, schemas/, server/
  components/   komponen bersama (ui/, layout/, shared/)
  config/       izin per peran, menu navigasi
  server/       auth, database, penyimpanan file, rate limit, log
  lib/          helper umum (format rupiah, tanggal)
prisma/         schema.prisma, migrasi, seed
tests/unit/     unit test per modul
```

Kode yang mengakses database ada di `features/*/server/` dan hanya dipanggil dari server. Modul lain membaca data lewat file `server/` milik modul asalnya. Rinciannya ada di [docs/STRUKTUR-FOLDER.md](docs/STRUKTUR-FOLDER.md).

## Mengubah Skema Database

1. Ubah `prisma/schema.prisma`
2. `npm run db:migrate -- --name deskripsi-singkat` (contoh: `--name tambah-kolom-catatan-kamar`)
3. Commit `schema.prisma` **dan** folder migrasi baru di `prisma/migrations/`

Jangan mengedit file migrasi yang sudah di-commit; buat migrasi baru.

## Commit

Format Conventional Commits dengan ringkasan berbahasa Indonesia, mis. `feat(laporan): tambah unduh laporan PDF`. Aturan lengkap ada di ATURAN-KODE §10.

## Produksi (Docker)

```bash
docker build -t kosman .                                   # aplikasi
docker build -t kosman-migrate --target migrator .         # alat migrasi
docker run --rm --env-file .env kosman-migrate             # jalankan migrasi
docker run --rm --env-file .env kosman-migrate npx prisma db seed   # sekali, saat awal
docker run -d --name kosman --restart unless-stopped --env-file .env \
  -p 127.0.0.1:3000:3000 -v kosman-storage:/data/storage kosman
```

- Port hanya dibuka ke `127.0.0.1`; reverse proxy (Caddy atau Nginx dengan HTTPS) yang meneruskan dari internet.
- Yang wajib di-backup: database PostgreSQL dan volume `kosman-storage` (foto kamar, KTP, bukti transfer, foto komplain).
- `GET /api/health` mengembalikan 200 jika aplikasi dan database siap, 503 jika database tidak terhubung. Dipakai `HEALTHCHECK` Docker dan bisa dipakai uptime monitor.
- Log aplikasi berupa JSON satu baris: `docker logs kosman`.
- **Pengingat tagihan H-3** dijalankan crontab server sekali sehari. Isi `CRON_SECRET` di `.env`, lalu tambahkan lewat `crontab -e` (01.00 UTC = 08.00 WIB):

  ```
  0 1 * * * . /opt/kosman/.env; curl -fsS -m 60 -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/cron/pengingat-tagihan >> /var/log/kosman-cron.log 2>&1
  ```

  Path `/opt/kosman/.env` disesuaikan dengan lokasi file env di server. Aman dijalankan lebih dari sekali sehari: tagihan yang sudah diingatkan tidak diingatkan lagi. Jika server sempat mati di hari H-3, pengingat tetap dikirim di hari berikutnya sampai hari jatuh tempo.
- Pengamanan VPS ada di ATURAN-KODE §9.

## CI

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) menjalankan validasi skema Prisma, typecheck, lint, unit test, dan build di setiap push ke `main`/`dev` dan setiap pull request.
