# KOSMAN

Sistem Manajemen Kos-Kosan untuk Zanjabila Kos.

Stack: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL, Prisma 6, Better Auth.

- Daftar pekerjaan: [TASKS.md](TASKS.md)
- **Aturan kode, keamanan, dan commit (wajib dibaca):** [docs/ATURAN-KODE.md](docs/ATURAN-KODE.md)
- Struktur folder: [docs/STRUKTUR-FOLDER.md](docs/STRUKTUR-FOLDER.md)

## Menjalankan di Lokal

Butuh: Node.js 20+, dan Docker Desktop (atau PostgreSQL yang sudah terpasang).

```bash
# 1. Install dependency (otomatis menjalankan prisma generate)
npm install

# 2. Siapkan env, lalu isi BETTER_AUTH_SECRET dengan string acak
#    (buat dengan: openssl rand -base64 32)
cp .env.example .env

# 3. Jalankan PostgreSQL
npm run db:up

# 4. Buat tabel dari migrasi
npm run db:migrate

# 5. Buat akun Pemilik pertama + kategori keuangan default
npm run db:seed

# 6. Jalankan aplikasi
npm run dev
```

Login Pemilik memakai `SEED_PEMILIK_EMAIL` dan `SEED_PEMILIK_PASSWORD` di `.env`.

Tidak ada halaman daftar akun. Akun Penjaga Kos dan Penghuni dibuat oleh Pemilik dari dalam aplikasi.

## Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development |
| `npm run build` | Build produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm run db:up` | Jalankan PostgreSQL di Docker |
| `npm run db:migrate` | Buat/jalankan migrasi setelah mengubah `prisma/schema.prisma` |
| `npm run db:deploy` | Jalankan migrasi di server produksi |
| `npm run db:seed` | Isi data awal |
| `npm run db:studio` | Lihat isi database di browser |
| `npm run db:reset` | Hapus semua data dan jalankan ulang migrasi + seed |

## Mengubah Skema Database

1. Ubah `prisma/schema.prisma`
2. `npm run db:migrate -- --name deskripsi-singkat` (contoh: `--name tambah-kolom-catatan-kamar`)
3. Commit file `schema.prisma` **dan** folder migrasi baru di `prisma/migrations/`

Jangan mengedit file migrasi yang sudah di-commit.
