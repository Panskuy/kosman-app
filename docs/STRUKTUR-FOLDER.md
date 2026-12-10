# Struktur Folder KOSMAN

Prinsipnya ada tiga lapis:

1. **`src/app/`** hanya routing: `page.tsx`, `layout.tsx`, `route.ts`. Isinya tipis, cukup memanggil komponen dan fungsi dari `features/`.
2. **`src/features/<modul>/`** tempat semua logika bisnis per modul. Satu modul = satu folder, mengikuti modul di charter.
3. **`src/server/`** infrastruktur yang dipakai bersama (database, auth, storage, kirim notifikasi). Kalau vendor diganti, cukup ubah di sini.

```
kosman-app/
├── prisma/
│   ├── schema.prisma             Skema database (semua modul + tabel Better Auth)
│   ├── migrations/               Migrasi SQL, di-commit ke Git
│   └── seed.ts                   Akun Pemilik pertama + kategori keuangan default
├── prisma.config.ts              Konfigurasi Prisma CLI (lokasi skema, migrasi, seed)
├── docker-compose.yml            PostgreSQL untuk development lokal
├── .env.example                  Contoh variabel lingkungan
├── docs/                         Dokumentasi teknis (deliverable 4)
├── public/images/                Aset statis (logo, ilustrasi)
├── scripts/                      Skrip sekali jalan: seed, import data awal dari Excel (WBS 1.6.6)
├── tests/
│   ├── unit/                     Uji fungsi per modul (WBS 1.3.5, 1.4.9)
│   ├── integration/              Uji alur antar-modul
│   └── e2e/                      Uji alur di browser (skenario UAT)
└── src/
    ├── app/                      ROUTING SAJA
    │   ├── (public)/             Tanpa login: calon penghuni
    │   │   └── kamar/[slug]/booking  Kosong; tidak dipakai sejak CR-01 (booking lewat WhatsApp)
    │   ├── (auth)/login
    │   ├── (admin)/admin/        Pemilik + Penjaga Kos
    │   │   ├── dashboard         Dashboard kamar (3.10)
    │   │   ├── kamar             Data kamar (3.2)
    │   │   ├── penghuni          Data penghuni (3.4)
    │   │   ├── booking           Kosong; tidak dipakai sejak CR-01
    │   │   ├── pembayaran        Verifikasi pembayaran (3.5)
    │   │   ├── komplain          Penanganan komplain (3.6)
    │   │   ├── pengumuman        Broadcast (3.7)
    │   │   ├── keuangan          Pemasukan & pengeluaran (3.8), hanya Pemilik
    │   │   ├── laporan           Laporan keuangan (3.9), hanya Pemilik
    │   │   └── pengguna          Kelola akun Penjaga & Penghuni (3.1)
    │   ├── (penghuni)/penghuni/  Akun Penghuni
    │   │   ├── beranda, tagihan, riwayat, komplain, pengumuman, profil
    │   └── api/                  Route handler yang tidak cocok jadi Server Action
    │       ├── cron/pengingat-tagihan   Dipanggil penjadwal harian (H-3)
    │       ├── laporan/[periode]/pdf    Unduh laporan
    │       ├── laporan/[periode]/excel
    │       └── files/[...path]          Sajikan file privat (KTP) dengan cek role
    │
    ├── features/                 LOGIKA PER MODUL
    │   └── <modul>/
    │       ├── components/       Komponen UI khusus modul ini
    │       ├── server/           Query DB, Server Actions, aturan bisnis (server-only)
    │       └── schemas/          Skema validasi input (dipakai client & server)
    │
    ├── components/
    │   ├── ui/                   Komponen dasar tanpa logika bisnis: Button, Input, Badge, Modal, Table
    │   ├── layout/               Sidebar, Header, shell per role
    │   └── shared/               Komponen lintas modul: UploadFoto, StatusBadge, EmptyState
    │
    ├── middleware.ts             Redirect ke /login jika tidak ada cookie sesi
    ├── server/                   INFRASTRUKTUR
    │   ├── db/prisma.ts          Instance PrismaClient (satu-satunya tempat membuat client)
    │   ├── auth/auth.ts          Konfigurasi Better Auth
    │   ├── auth/session.ts       getSession, requireSession, requireRole, requirePermission
    │   ├── storage/              Upload/hapus file (publik vs privat)
    │   ├── notification/         Kirim email / buat link WhatsApp
    │   └── jobs/                 Logika job terjadwal (pengingat H-3)
    │
    ├── config/
    │   ├── env.ts                Validasi env server (zod)
    │   └── permissions.ts        Role + matriks izin (dipakai Better Auth, server, dan UI)
    ├── lib/
    │   └── auth-client.ts        Better Auth untuk Client Component (signIn, signOut, useSession)
    ├── hooks/                    React hook lintas modul
    └── types/                    Tipe global
```

## Pemetaan Modul ke WBS

| Folder `features/` | Deliverable | WBS |
|---|---|---|
| `auth` | 3.1 Akun dan hak akses | 1.3.2 |
| `kamar` | 3.2 Pengelolaan kamar | 1.3.3 |
| `booking` | 3.3 Booking dan persetujuan. Kosong sejak CR-01: tombol WhatsApp ada di `kamar`, pendaftaran di `penghuni` | 1.4.1 |
| `penghuni` | 3.4 Data penghuni | 1.3.4 |
| `pembayaran` | 3.5 Pembayaran dan riwayat transaksi | 1.4.2 |
| `notifikasi` | 3.5 Pengingat tagihan H-3 | 1.4.3 |
| `komplain` | 3.6 Komplain fasilitas dan umum | 1.4.4 |
| `pengumuman` | 3.7 Broadcast pengumuman | 1.4.5 |
| `keuangan` | 3.8 Pemasukan dan pengeluaran | 1.4.6 |
| `laporan` | 3.9 Laporan keuangan | 1.4.7 |
| `dashboard` | 3.10 Dashboard kamar | 1.4.8 |

## Aturan

1. **Arah import satu arah:** `app` → `features` → `server` / `components` / `lib` / `config`. `server/` dan `lib/` tidak boleh import dari `features/`.
2. **Antar-modul lewat `server/` modul tujuan.** Contoh: `laporan` yang perlu data tunggakan memanggil `ambilTunggakan` dari `features/pembayaran/server/`, bukan menulis query tagihan sendiri.
3. **Cek hak akses di server.** Setiap Server Action dan route handler wajib memanggil `requirePermission(...)` dari `src/server/auth/session.ts`. Menyembunyikan tombol di UI (`roleHasPermission`) tidak cukup. Izin baru ditambahkan di `src/config/permissions.ts`.
4. **Prisma hanya diimpor di `server/` dan `features/*/server/`.** Jangan impor `@/server/db/prisma` dari komponen client.
5. **File privat (KTP/KTM, bukti bayar)** tidak disimpan di `public/`. Disajikan lewat `api/files/` yang mengecek role.
6. **Komponen** baru dipindah ke `components/shared/` kalau dipakai minimal dua modul. Sebelum itu tetap di `features/<modul>/components/`.
7. **Penamaan:** folder dan route dalam bahasa Indonesia sesuai istilah charter (`kamar`, `penghuni`, `tagihan`), file komponen PascalCase (`KamarCard.tsx`), file lain kebab-case (`kamar-queries.ts`).
8. File `.gitkeep` hanya penanda folder kosong. Hapus begitu folder sudah berisi file.

## Route Group

Nama dalam kurung seperti `(admin)` tidak muncul di URL. Fungsinya supaya tiap kelompok punya `layout.tsx` dan pengecekan role sendiri:

| Group | URL | Siapa |
|---|---|---|
| `(public)` | `/kamar`, `/kamar/a3` | Semua orang |
| `(auth)` | `/login` | Belum login |
| `(admin)` | `/admin/...` | Pemilik, Penjaga Kos (halaman `keuangan` dan `laporan` hanya Pemilik) |
| `(penghuni)` | `/penghuni/...` | Penghuni |
