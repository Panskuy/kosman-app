# KOSMAN — Instruksi untuk Claude

Sistem manajemen kos Zanjabila Kos. Next.js 15 (App Router), React 19, TypeScript, Tailwind 4, PostgreSQL, Prisma 6, Better Auth.

Baca sebelum menulis kode:

- [docs/ATURAN-KODE.md](docs/ATURAN-KODE.md) — aturan wajib (keamanan, data pribadi, Prisma, pola Server Action, commit)
- [docs/STRUKTUR-FOLDER.md](docs/STRUKTUR-FOLDER.md) — letak file dan arah import
- [TASKS.md](TASKS.md) — daftar task dan acceptance criteria dari Project Charter

## Git

- **Jangan menjalankan `git commit`, `git push`, atau perintah git yang mengubah riwayat.** User yang melakukan commit.
- Setiap selesai satu perubahan logis, berikan pesan commit siap salin sesuai format ATURAN-KODE §10.2 (Conventional Commits, ringkasan bahasa Indonesia, tanpa footer `Refs: WBS`). Jika perubahan sebaiknya dipecah jadi beberapa commit, berikan pesan per commit beserta file yang masuk ke masing-masing.

## Aturan yang paling sering terlewat

- Setiap Server Action / route handler diawali `requirePermission(...)` dari `src/server/auth/session.ts`.
- ID milik user diambil dari sesi, tidak dari input (cegah IDOR).
- Input divalidasi zod di server. Jangan `data: input` mentah ke Prisma.
- Query memakai `select`. `fotoIdentitasPath` hanya untuk role dengan izin `penghuni: ["read-identitas"]`.
- File di `features/*/server/` diawali `import "server-only";`.
- Uang `Int` rupiah. Perubahan multi-tabel dalam `transaksi()` (`src/server/db/transaksi.ts`), bukan `prisma.$transaction` langsung.
- Log lewat `log` dari `src/server/log.ts`, bukan `console.*`. Upload dibatasi `cobaAmbilJatah("upload", ...)`.
- Login dan ganti password sendiri lewat `authClient` (HTTP, kena rate limit). Aksi admin (buat akun, reset, nonaktifkan) lewat Server Action + `auth.api.*` dengan `headers`.
- Jangan membaca, menampilkan, atau mengirim isi `.env` dan secret lain.
- Skema berubah → `npm run db:migrate -- --name ...`. Migrasi yang sudah ada tidak diedit.
- Fitur di luar scope charter (TASKS.md §10) tidak dikerjakan. Aturan bisnis yang belum jelas (TASKS.md §9) ditanyakan, tidak dikarang.

## Verifikasi

Sebelum menyatakan selesai: `npm run typecheck`, `npm run lint`, dan `npm test`.
