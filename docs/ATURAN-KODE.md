# Aturan Kode KOSMAN

Wajib diikuti semua anggota tim dan AI assistant. Aturan bertanda **WAJIB** tidak boleh dilanggar; pelanggaran harus diperbaiki sebelum merge.

Dokumen terkait:
- Struktur folder dan arah import: [STRUKTUR-FOLDER.md](STRUKTUR-FOLDER.md)
- Daftar pekerjaan: [../TASKS.md](../TASKS.md)

Daftar isi:
1. [Prinsip](#1-prinsip)
2. [Keamanan Aplikasi](#2-keamanan-aplikasi)
3. [Data Pribadi dan Kebocoran Data](#3-data-pribadi-dan-kebocoran-data)
4. [Database dan Prisma](#4-database-dan-prisma)
5. [Penulisan Kode](#5-penulisan-kode)
6. [Pola Standar per Modul](#6-pola-standar-per-modul)
7. [UI dan Frontend](#7-ui-dan-frontend)
8. [Pengujian](#8-pengujian)
9. [Keamanan Server (VPS)](#9-keamanan-server-vps)
10. [Git dan Commit](#10-git-dan-commit)
11. [Alur Kerja Tim](#11-alur-kerja-tim)
12. [Checklist Sebelum Commit](#12-checklist-sebelum-commit)

---

## 1. Prinsip

1. **Server tidak percaya client.** Semua yang datang dari browser (form, URL, cookie, header, ID) dianggap bisa dipalsukan. Validasi dan cek izin selalu di server.
2. **Izin minimum.** Setiap role hanya dapat yang dia butuhkan (matriks di `src/config/permissions.ts`). Kalau ragu, tolak.
3. **Satu tempat untuk satu hal.** Aturan bisnis kamar hanya di `features/kamar/server/`. Daftar izin hanya di `permissions.ts`. Jangan menyalin logika.
4. **Gagal dengan aman.** Error tidak boleh membuka detail internal, dan tidak boleh meninggalkan data setengah tersimpan.
5. **Ikuti charter.** Fitur di luar scope (TASKS.md §10) tidak dikerjakan tanpa change request.

---

## 2. Keamanan Aplikasi

### 2.1 Autentikasi dan otorisasi — WAJIB

- **Setiap Server Action dan route handler dimulai dengan cek izin:**
  ```ts
  const session = await requirePermission({ kamar: ["update"] });
  ```
  Server Action adalah endpoint publik. Siapa pun bisa memanggilnya langsung tanpa membuka halaman, jadi tombol yang disembunyikan di UI **bukan** pengaman.
- Pengecekan di `middleware.ts` hanya penyaring awal (cek cookie). Jangan mengandalkannya untuk izin.
- Izin baru ditambahkan di `src/config/permissions.ts`, bukan dengan `if (role === "pemilik")` yang tersebar di mana-mana.
- Halaman `keuangan` dan `laporan` wajib `requirePermission` sendiri di `page.tsx`, karena layout `/admin` juga mengizinkan Penjaga.

### 2.2 Kepemilikan data (cegah IDOR) — WAJIB

Penghuni hanya boleh mengakses data miliknya. ID milik user **selalu diambil dari sesi**, tidak pernah dari input.

```ts
// SALAH: penghuni bisa ganti tagihanId milik orang lain
const tagihan = await prisma.tagihan.findUnique({ where: { id: input.tagihanId } });

// BENAR: dibatasi ke penghuni yang sedang login
const tagihan = await prisma.tagihan.findFirst({
  where: { id: input.tagihanId, penghuni: { userId: session.user.id } },
});
if (!tagihan) return gagal("Tagihan tidak ditemukan");
```

Berlaku juga untuk komplain umum: hanya Pemilik, Penjaga, dan pelapor (`pelaporId = session.user.id`) yang boleh membaca.

### 2.3 Validasi input — WAJIB

- Semua input divalidasi dengan **zod** di server, skema disimpan di `features/<modul>/schemas/`.
- Skema yang sama boleh dipakai di form client untuk UX, tapi validasi server tetap wajib.
- Pakai `.strict()` atau pilih field eksplisit. Jangan teruskan objek input mentah ke Prisma (`data: input`), karena user bisa menyisipkan field seperti `status` atau `role`.
- Batasi panjang string (`.max()`), rentang angka (`.int().positive()`), dan enum.

### 2.4 Upload file — WAJIB

| Aturan | Nilai |
|---|---|
| Tipe yang diizinkan | `image/jpeg`, `image/png`, `image/webp`. Bukti bayar boleh juga `application/pdf` |
| Ukuran maksimum | 5 MB per file |
| Cek tipe | Dari isi file (magic bytes), bukan dari ekstensi atau `file.type` kiriman browser |
| Nama file | Dibuat server (`cuid()` + ekstensi). Nama asli dari user tidak dipakai di path |
| Dilarang | SVG, HTML, dan file eksekusi apa pun |
| Lokasi | KTP/KTM, bukti bayar, foto komplain → storage **privat**. Foto kamar → boleh publik |
| Akses file privat | Hanya lewat `app/api/files/[...path]` yang cek izin. Jangan pernah taruh di `public/` |

### 2.5 Secret dan env — WAJIB

- Secret hanya di `.env`. File `.env` **tidak pernah di-commit**, dikirim lewat chat, atau ditempel di dokumen.
- Variabel baru wajib ditambahkan ke `src/config/env.ts` (validasi) **dan** `.env.example` (dengan nilai contoh, bukan nilai asli).
- Awalan `NEXT_PUBLIC_` berarti nilainya terkirim ke browser. Jangan pernah dipakai untuk secret.
- Endpoint cron (`/api/cron/*`) wajib dilindungi header rahasia (`CRON_SECRET`), karena dipanggil tanpa sesi login.

### 2.6 Kode server tidak boleh bocor ke browser — WAJIB

- File di `features/*/server/` diawali `import "server-only";`. Kalau file itu tidak sengaja diimpor dari Client Component, build langsung gagal.
- `@/server/db/prisma` dan `@/server/auth/auth` hanya diimpor dari kode server.

### 2.7 Error

- Ke client hanya kirim pesan umum dalam bahasa Indonesia ("Gagal menyimpan data kamar"). Jangan kirim `error.message` dari Prisma, stack trace, atau nama tabel.
- Detail error dicatat di server dengan `log.error("kejadian", error, { id })` dari `src/server/log.ts` (JSON satu baris), tanpa data pribadi (lihat §3). Jangan `console.*` langsung.
- Gunakan tipe hasil yang seragam (§6.2), jangan `throw` ke UI untuk error yang bisa diduga.

### 2.8 Lain-lain

- Dilarang: `dangerouslySetInnerHTML`, `eval`, `new Function`, `$queryRawUnsafe`, `$executeRawUnsafe`.
- Redirect setelah login hanya ke path internal (diawali `/`, bukan `//` atau `http`), untuk mencegah open redirect lewat `?next=`.
- Rate limit Better Auth jangan dimatikan. Rate limit hanya berlaku untuk request HTTP ke `/api/auth/*`, jadi **aksi yang memeriksa password (login, ganti password sendiri) wajib lewat `authClient`**, bukan `auth.api.*` dari Server Action. Kalau tidak, password bisa ditebak tanpa batas.
- Aksi admin oleh Pemilik yang sudah login (buat akun, reset password orang lain, nonaktifkan akun) justru lewat Server Action yang memanggil `auth.api.*` **dengan `headers: await headers()`**. Dengan begitu server bisa menambah pengecekan sendiri (misalnya tidak boleh mengubah akun Pemilik atau diri sendiri), dan plugin admin tetap memeriksa izin sesi.
- Aksi yang menerima upload memanggil `cobaAmbilJatah("upload", session.user.id)` dari `src/server/rate-limit.ts` sebelum memproses file.
- Header keamanan (CSP, HSTS, X-Frame-Options, dll.) diatur di `next.config.ts`. Jika menambah script/gambar dari domain lain, domain itu harus ditambahkan ke CSP secara sadar.
- Saat pengembangan, jangan menonaktifkan pengecekan keamanan "sementara". Itu sering lupa dikembalikan.

---

## 3. Data Pribadi dan Kebocoran Data

Data sensitif di KOSMAN: foto KTP/KTM, nomor HP, kontak darurat, bukti transfer, data keuangan, password.

- **Pilih field secara eksplisit** dengan `select`. Jangan mengembalikan seluruh baris ke client:
  ```ts
  // SALAH: fotoIdentitasPath ikut terkirim ke Penjaga
  return prisma.penghuni.findMany({ include: { user: true } });

  // BENAR
  return prisma.penghuni.findMany({
    select: {
      id: true,
      noHp: true,
      user: { select: { name: true } },
      ...(bolehLihatIdentitas ? { fotoIdentitasPath: true } : {}),
    },
  });
  ```
- `fotoIdentitasPath` hanya dikembalikan jika `roleHasPermission(role, { penghuni: ["read-identitas"] })`.
- Tabel `account` (berisi hash password) dan `session` tidak pernah di-query dari kode fitur. Itu urusan Better Auth.
- **Log tanpa data pribadi.** Jangan `console.log` objek user, penghuni, request body, atau token. Cukup ID.
- **Data uji** memakai data palsu. Data asli penghuni dari WhatsApp/Excel hanya dimasukkan ke database produksi (WBS 1.6.6), tidak ke database lokal atau di-commit ke repo.
- Screenshot untuk dokumentasi, panduan, atau laporan wajib memakai data palsu, atau KTP dan nomor HP disamarkan.
- Ekspor laporan (PDF/Excel) hanya untuk Pemilik dan tidak boleh disimpan di storage publik.

---

## 4. Database dan Prisma

- **Uang:** `Int` dalam rupiah. Dilarang `Float` untuk uang.
- **Tanggal:** disimpan UTC. Tampilkan dengan zona `Asia/Jakarta`. Field yang hanya tanggal (jatuh tempo, tanggal masuk) memakai `@db.Date`.
- **Perubahan banyak tabel wajib dalam transaksi.** Contoh: daftarkan penghuni = buat data penghuni + ubah status kamar jadi `TERISI`; terima pembayaran = tagihan jadi `LUNAS` + catat pemasukan sewa.
  ```ts
  await transaksi(async (tx) => { ... }); // src/server/db/transaksi.ts
  ```
  Pakai `transaksi()`, bukan `prisma.$transaction` langsung: sudah ada batas waktu dan retry otomatis saat deadlock. Karena bisa diulang, jangan simpan/hapus file atau kirim email di dalamnya.
- **Cegah bentrok status (race condition):** ubah status dengan syarat status lama, lalu cek jumlah baris yang berubah.
  ```ts
  const { count } = await tx.kamar.updateMany({
    where: { id: kamarId, status: "KOSONG" },
    data: { status: "TERBOOKING" },
  });
  if (count === 0) throw new Error("KAMAR_TIDAK_TERSEDIA");
  ```
- **Hindari N+1 query:** ambil relasi dengan `select`/`include` dalam satu query, bukan query di dalam loop.
- **Daftar panjang pakai pagination** (`take` + `skip` atau cursor). Jangan `findMany()` tanpa batas untuk transaksi, pembayaran, dan komplain.
- **Index:** kolom yang sering dipakai di `where` / `orderBy` diberi `@@index`.
- **Raw SQL** hanya jika Prisma tidak sanggup, dan wajib pakai tagged template `prisma.$queryRaw\`...\``, yang otomatis aman dari SQL injection.
- **Migrasi:**
  - Ubah skema → `npm run db:migrate -- --name deskripsi-singkat` → commit `schema.prisma` + folder migrasi bersamaan.
  - Migrasi yang sudah di-commit **tidak boleh diedit**. Buat migrasi baru untuk perbaikan.
  - Hapus kolom/tabel hanya setelah dibahas tim, karena data produksi ikut hilang.
  - Produksi pakai `npm run db:deploy`, **tidak pernah** `db:migrate` atau `db:reset`.
- Nama model dan enum PascalCase bahasa Indonesia, field camelCase, tabel snake_case lewat `@@map`.

---

## 5. Penulisan Kode

### 5.1 TypeScript

- `strict` tetap aktif. Dilarang `any`, `@ts-ignore`, `@ts-expect-error` tanpa komentar alasan, dan non-null assertion `!` tanpa alasan.
- Tipe dari Prisma (`import type { Kamar } from "@prisma/client"`) dan dari zod (`z.infer<typeof schema>`) dipakai ulang. Jangan menulis ulang tipe yang sama.
- Pakai `import type` untuk impor yang hanya tipe.

### 5.2 Penamaan

| Hal | Aturan | Contoh |
|---|---|---|
| Istilah domain | Bahasa Indonesia sesuai charter | `kamar`, `penghuni`, `tagihan`, `komplain` |
| Variabel / fungsi | camelCase, kata kerja untuk fungsi | `buatKamar`, `terbitkanTagihanPeriode`, `totalPemasukan` |
| Komponen React | PascalCase, file sama dengan nama | `KamarCard.tsx` |
| File non-komponen | kebab-case | `kamar-queries.ts`, `kamar-actions.ts` |
| Konstanta | UPPER_SNAKE_CASE | `MAKS_UKURAN_FILE` |
| Boolean | awalan `is`/`has`/`boleh` | `isAktif`, `bolehLihatIdentitas` |

Istilah teknis umum (`id`, `status`, `createdAt`, `props`, `schema`) tetap bahasa Inggris. Jangan campur dua bahasa dalam satu nama (`getKamarData` → `ambilDataKamar` atau `getKamar`).

### 5.3 Kerapian

- Satu fungsi satu tugas. Fungsi lebih dari ±50 baris atau komponen lebih dari ±200 baris dipecah.
- Hindari angka/teks ajaib. Taruh di konstanta (`HARI_PENGINGAT = 3`).
- Komentar menjelaskan **kenapa**, bukan **apa**. Jangan biarkan kode mati atau `console.log` debug.
- Tidak ada `TODO` tanpa nama dan kode WBS: `// TODO(pandega, 1.4.3): kirim email`.
- Import diurutkan: paket luar → `@/...` → relatif, dipisah baris kosong.
- Jangan menambah dependency baru tanpa dibahas di grup tim (cek ukuran, lisensi, dan apakah masih dirawat).

### 5.4 Server vs Client Component

- Default Server Component. `"use client"` hanya untuk komponen yang butuh state, event handler, atau hook browser.
- Taruh `"use client"` sedalam mungkin (komponen kecil), bukan di halaman penuh.
- Data diambil di Server Component, lalu diteruskan ke Client Component sebagai props yang sudah dipilih fieldnya.

---

## 6. Pola Standar per Modul

### 6.1 Isi folder modul

```
features/kamar/
├── schemas/kamar-schema.ts       zod: buatKamarSchema, ubahStatusSchema
├── server/kamar-queries.ts       baca data (dipakai Server Component)
├── server/kamar-actions.ts       "use server": ubah data (dipakai form)
└── components/KamarForm.tsx      UI khusus modul
```

### 6.2 Bentuk Server Action

Semua Server Action mengikuti urutan yang sama: **izin → validasi → kerjakan → revalidate → hasil**.

```ts
"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

import { buatKamarSchema } from "../schemas/kamar-schema";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export async function buatKamar(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requirePermission({ kamar: ["create"] });                // 1. izin

  const parsed = buatKamarSchema.safeParse(input);                 // 2. validasi
  if (!parsed.success) {
    return { ok: false, error: "Data tidak valid", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  try {
    const kamar = await prisma.kamar.create({                      // 3. kerjakan
      data: parsed.data,
      select: { id: true },
    });
    revalidatePath("/admin/kamar");                                // 4. revalidate
    return { ok: true, data: kamar };                              // 5. hasil
  } catch (error) {
    log.error("buatKamar gagal", error);
    return { ok: false, error: "Gagal menyimpan data kamar" };
  }
}
```

> `ActionResult` dipindah ke `src/types/` saat modul pertama dibuat, lalu dipakai semua modul.

---

## 7. UI dan Frontend

- Komponen dasar (Button, Input, Badge, Modal) dibuat sekali di `components/ui/` dan dipakai ulang. Jangan membuat tombol baru di tiap halaman.
- Desain mengikuti mockup yang disetujui di WBS 1.2.4. Perubahan tampilan besar dibahas dengan UI/UX dulu.
- Tampilan wajib nyaman di HP, karena penghuni dan calon penghuni kebanyakan membuka dari HP.
- Setiap daftar punya 3 keadaan: **memuat**, **kosong**, dan **error**. Keadaan memuat ditunjukkan `LabelMenu` di menu.
- **Jangan memakai `loading.tsx`.** Di Next 15.5 file itu membuat aksi di halamannya sering macet di "Menyimpan..." walau datanya sudah tersimpan (terukur 41 dari 60 kali di penerbitan tagihan, 0 dari 60 tanpa file itu), dan membuat halaman yang ditolak berstatus 200, bukan 403.
- Tombol submit dinonaktifkan saat proses berjalan, untuk mencegah data dobel (penghuni/pembayaran terkirim dua kali).
- Aksi yang tidak bisa dibatalkan (hapus kamar, tolak bukti bayar) wajib konfirmasi.
- Format seragam lewat helper di `src/lib/`: rupiah `Rp1.500.000`, tanggal `9 Des 2026`.
- Aksesibilitas dasar: setiap input punya `<label>`, gambar punya `alt`, kontras teks cukup, bisa dipakai dengan keyboard.
- Teks UI dalam bahasa Indonesia yang konsisten dengan istilah charter.

---

## 8. Pengujian

- Logika bisnis penting wajib punya unit test di `tests/unit/`: perhitungan laporan keuangan, transisi status kamar/tagihan/komplain, pemilihan tagihan untuk pengingat H-3, dan aturan izin.
- Setiap modul diverifikasi terhadap acceptance criteria di TASKS.md sebelum ditandai selesai.
- Bug yang ditemukan QA diperbaiki bersama test yang membuktikan bug itu tidak muncul lagi (jika memungkinkan).
- Uji izin secara negatif: pastikan Penjaga **tidak bisa** membuka KTP, Penghuni **tidak bisa** melihat tagihan orang lain.
- Pengujian memakai database lokal/terpisah, **tidak pernah** database produksi.

---

## 9. Keamanan Server (VPS)

Untuk WBS 1.6 (deployment). Dicek BE sebelum rilis.

- [ ] Login SSH hanya dengan kunci. Login password dan login `root` dimatikan.
- [ ] Firewall hanya membuka port 22, 80, 443. Port database (5432) **tidak** dibuka ke publik (saat ini sudah hanya `127.0.0.1`).
- [ ] `fail2ban` aktif untuk SSH.
- [ ] Aplikasi berjalan sebagai user biasa, bukan `root`.
- [ ] HTTPS wajib (reverse proxy + sertifikat Let's Encrypt). HTTP dialihkan ke HTTPS.
- [ ] Port aplikasi Node (3000) hanya bisa diakses dari reverse proxy, bukan dari internet. Reverse proxy mengisi `X-Forwarded-For` dengan IP asli. Rate limit login memakai IP ini, jadi kalau port 3000 terbuka, penyerang bisa memalsukan IP dan melewati rate limit.
- [ ] Header keamanan dipasang: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Content-Security-Policy`.
- [ ] User database aplikasi bukan superuser dan hanya punya akses ke database `kosman` (saat ini `kosman_app`, sudah sesuai).
- [ ] File `.env` produksi `chmod 600`, tidak ada di folder yang bisa diakses web.
- [ ] Backup database dan file upload berkala, dan **pemulihan sudah pernah diuji** (WBS 1.6.3).
- [ ] Update keamanan OS dan `npm audit` dicek tiap minggu selama proyek.
- [ ] Database dev/test terpisah dari database produksi.

---

## 10. Git dan Commit

### 10.1 Siapa yang commit

- **Commit dan push dilakukan oleh developer sendiri.** AI assistant tidak menjalankan `git commit` atau `git push`. Setelah menyelesaikan perubahan, AI memberikan pesan commit siap pakai sesuai format di bawah.

### 10.2 Format pesan commit (Conventional Commits)

```
<tipe>(<scope>): <ringkasan>

<isi: kenapa perubahan ini dibuat, opsional>
```

Tidak perlu footer referensi WBS.

**Tipe:**

| Tipe | Kapan |
|---|---|
| `feat` | Fitur baru |
| `fix` | Perbaikan bug |
| `refactor` | Ubah struktur kode tanpa mengubah perilaku |
| `perf` | Peningkatan performa |
| `style` | Format kode saja (spasi, titik koma), bukan CSS |
| `test` | Tambah/ubah test |
| `docs` | Dokumentasi |
| `chore` | Konfigurasi, dependency, tooling |
| `db` | Perubahan skema Prisma + migrasi |
| `security` | Perbaikan keamanan |

**Scope:** nama modul (`auth`, `kamar`, `penghuni`, `booking`, `pembayaran`, `notifikasi`, `komplain`, `pengumuman`, `keuangan`, `laporan`, `dashboard`) atau area (`ui`, `db`, `config`, `deps`).

**Aturan ringkasan:**
- Bahasa Indonesia, kalimat perintah, huruf kecil di awal, tanpa titik di akhir.
- Maksimal 72 karakter.
- Menjelaskan **apa** yang berubah, bukan "update" atau "fix bug".

**Contoh:**

```
feat(kamar): cegah dua admin mengubah status kamar bersamaan

Update status memakai syarat status lama di dalam transaksi
supaya perubahan yang datang belakangan tidak menimpa yang pertama.
```

```
fix(pembayaran): cegah penghuni melihat tagihan milik penghuni lain
```

```
db(komplain): tambah index jenis dan status komplain
```

Breaking change (mengubah perilaku yang sudah dipakai modul lain): tambahkan `!` setelah scope, misalnya `refactor(auth)!: ...`, dan jelaskan di isi commit.

### 10.3 Ukuran commit

- Satu commit = satu perubahan logis. Jangan menggabungkan fitur kamar dan perbaikan laporan dalam satu commit.
- Perubahan skema + migrasi + kode yang memakainya boleh satu commit agar tidak ada commit yang rusak.
- Setiap commit harus lolos `npm run typecheck`, `npm run lint`, dan `npm test`.

### 10.4 Branch

| Branch | Fungsi |
|---|---|
| `main` | Versi stabil / produksi. Tidak boleh push langsung |
| `dev` | Gabungan fitur yang siap diuji |
| `feat/<modul>-<ringkas>` | Fitur baru, contoh `feat/pembayaran-verifikasi` |
| `fix/<modul>-<ringkas>` | Perbaikan bug, contoh `fix/pembayaran-status-lunas` |

- Merge ke `dev` lewat Pull Request, minimal direview 1 anggota lain.
- Dilarang `git push --force` ke `main` dan `dev`.
- Hapus branch setelah di-merge.

### 10.5 Jangan pernah di-commit

`.env` (semua kecuali `.env.example`), `node_modules/`, `.next/`, file upload, dump/backup database, data asli penghuni dari Excel/WhatsApp, kunci SSH, dan file pribadi editor.

---

## 11. Alur Kerja Tim

1. **Ambil task dari TASKS.md.** Kabari di grup sebelum mulai, agar tidak dikerjakan dua orang.
2. **Buat branch** dari `dev` sesuai §10.4.
3. **Kerjakan** sesuai pola §6. Kalau butuh perubahan skema, kabari DB dan BE dulu karena berdampak ke modul lain.
4. **Cek** dengan checklist §12.
5. **Commit** dengan format §10.2, lalu buat Pull Request ke `dev`.
6. **Review:** reviewer mengecek §2 dan §3 secara khusus, bukan hanya "jalan atau tidak".
7. **Centang task** di TASKS.md setelah di-merge dan lolos acceptance criteria.

Hal yang tidak jelas di charter (TASKS.md §9) ditanyakan ke BA/PM dulu. Jangan mengarang aturan bisnis sendiri.

---

## 12. Checklist Sebelum Commit

- [ ] `npm run typecheck` lolos
- [ ] `npm run lint` lolos
- [ ] `npm test` lolos
- [ ] Setiap Server Action / route handler baru memanggil `requirePermission`
- [ ] Input divalidasi zod di server
- [ ] Data milik user dibatasi dengan ID dari sesi (bukan dari input)
- [ ] Query memakai `select` dan tidak mengembalikan field sensitif ke role yang tidak berhak
- [ ] Tidak ada secret, `.env`, data asli, atau `console.log` debug yang ikut ter-commit
- [ ] Perubahan skema disertai migrasi
- [ ] Tampilan dicek di ukuran HP
- [ ] Pesan commit sesuai format §10.2
