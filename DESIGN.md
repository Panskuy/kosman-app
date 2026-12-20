# DESIGN: KOSMAN Zanjabila Kos

Arah visual dan sistem desain untuk seluruh layar KOSMAN. Dokumen ini jadi acuan desain di Figma (WBS 1.2.4) dan implementasi frontend.

| Item | Isi |
|---|---|
| Arah terpilih | **Opsi A · Jahe Hangat** (dipilih 9 Desember 2026 dari lima opsi) |
| Figma | File "KOSMAN · Opsi Arah UI", halaman "5 opsi · target 18–30", section "A · Jahe Hangat" ([buka](https://www.figma.com/design/VPs8z3bJTJBMsZiTvOzkVA?node-id=18-370)) |
| Layar yang sudah digambar | Daftar kamar (HP), detail kamar + booking (HP; sejak CR-01 form booking diganti tombol WhatsApp), beranda penghuni (HP), dashboard kamar admin (desktop) |
| Kebutuhan produk | [PRD.md](PRD.md) |
| Aturan kode | [docs/ATURAN-KODE.md](docs/ATURAN-KODE.md) |

---

## 1. Arah

**Design Read:** etalase kamar dan ruang penghuni untuk anak kuliah dan pekerja usia 18 sampai 30, ditambah panel kerja pengelola. Gaya hospitality yang hangat dan tenang.

**Dial:** ENERGY 2 / RHYTHM 2 / MOTION 2.

| Dial | Arti untuk KOSMAN |
|---|---|
| ENERGY 2 | Hangat dan berkarakter (krem, jahe, pelat kuningan, judul serif), tetapi tidak ramai. Satu fokus per layar. |
| RHYTHM 2 | Pola layar konsisten. Variasi muncul dari isi: kartu foto besar di sisi publik, papan ubin padat di sisi admin. |
| MOTION 2 | Transisi pendek untuk perubahan keadaan (hover, tekan, buka dialog). Tidak ada animasi berulang atau animasi dekoratif. |

**Kenapa arah ini:**

1. Calon penghuni memilih kos dari HP berdasarkan foto dan harga. Karena itu kartu foto besar dipakai hanya untuk kamar kosong, dan kamar lain cukup disebut sebagai teks.
2. Nomor kamar memang cara penghuni dan pengelola menyebut kamar. Motif **pelat nomor pintu** dipakai di semua layar sebagai identitas.
3. Urusan bulanan penghuni yang paling sering adalah membayar. Beranda penghuni dibuka dengan tagihan bulan ini dan satu tombol unggah bukti.
4. Warna jahe `#8A4513` sudah jadi token brand di aplikasi (Zanjabila berarti jahe). Opsi A mematangkan identitas ini, tidak menggantinya.

**Prinsip:**

- **Status selalu berupa teks.** Warna hanya penguat. Contoh: "Kosong", "Belum bayar", "Komplain aktif".
- **Satu tindakan utama per layar.** Hanya tombol itu yang berwarna jahe solid.
- **Data asli atau placeholder jujur.** Tidak ada angka, nama, atau foto karangan.
- **Bahasa "kamu" untuk penghuni dan calon penghuni.** Sopan, tidak kaku.

---

## 2. Warna

### 2.1 Token

Nama token mengikuti Tailwind 4 (`@theme` di `src/app/globals.css`). Komponen memakai nama token, tidak memakai kode hex langsung.

| Token | Hex | Peran |
|---|---|---|
| `latar` | `#FBF6EF` | Latar halaman (krem) |
| `permukaan` | `#FFFDF9` | Kartu, panel, input, sidebar, navigasi bawah |
| `tinta` | `#2A1C12` | Teks utama |
| `redup` | `#6B5646` | Teks sekunder, meta, placeholder |
| `garis` | `#E8DCCB` | Pembatas dan tepi kartu (dekoratif) |
| `garis-input` | `#94826F` | Tepi input, kotak unggah, tombol sekunder |
| `brand` | `#8A4513` | Tombol utama, tautan, menu aktif, cincin fokus |
| `brand-hover` | `#723810` | Hover dan tekan tombol utama |
| `brand-soft` | `#F6EDE6` | Latar halus untuk penanda jahe |
| `segmen` | `#F3EADF` | Wadah filter segmen, chip fasilitas, menu sidebar aktif |
| `foto` | `#EFE6DA` | Latar placeholder foto |
| `kuningan` | `#D9B97E` | Isi pelat nomor kamar |
| `kuningan-garis` | `#B8955A` | Tepi pelat nomor kamar |

Warna status, masing-masing sepasang teks dan latar:

| Token | Teks | Latar | Dipakai untuk |
|---|---|---|---|
| `ok` / `ok-soft` | `#355E3B` (daun) | `#E4EDE1` | Kosong, Lunas, Disetujui, Selesai |
| `warn` / `warn-soft` | `#7A4F00` | `#FBEFD5` | Terbooking, Menunggu verifikasi, Diproses |
| `netral` / `netral-soft` | `#5A4A3E` | `#EFE6DA` | Terisi, Diterima |
| `danger` / `danger-soft` | `#B42318` | `#FDECEA` | Belum bayar, Ditolak, Komplain aktif, galat |

Aturan pemakaian:

- **Hanya satu aksen:** jahe. Kuningan hanya untuk pelat nomor. Warna status hanya untuk status.
- **Palet inti:** krem (netral), jahe, kuningan. Empat warna status bukan dekorasi dan tidak boleh dipakai di luar status.
- **Dilarang:** gradien, glow, glassmorphism, dan bayangan besar.

### 2.2 Kontras (WCAG AA)

Semua pasangan teks lolos AA. Teks normal minimal 4,5:1, teks besar dan elemen UI minimal 3:1.

| Pasangan | Rasio |
|---|---|
| `tinta` di `latar` / `permukaan` | 15,34 / 16,23 |
| `redup` di `latar` / `permukaan` | 6,41 / 6,79 |
| `redup` di `segmen` / `foto` | 5,80 / 5,58 |
| Putih di `brand` / `brand-hover` | 7,14 / 9,18 |
| `brand` di `latar` / `permukaan` / `segmen` | 6,64 / 7,03 / 6,00 |
| `tinta` di `kuningan` (nomor pelat) | 8,79 |
| `ok` di `ok-soft` / di `latar` | 6,22 / 6,94 |
| `warn` di `warn-soft` / di `permukaan` | 6,25 / 7,02 |
| `netral` di `netral-soft` / di `permukaan` | 6,84 / 8,32 |
| `danger` di `danger-soft` / di `permukaan` | 5,75 / 6,47 |
| `garis-input` di `permukaan` / `latar` (elemen UI) | 3,64 / 3,44 |

`garis` (`#E8DCCB`, 1,33:1) **tidak boleh** jadi satu-satunya penanda batas elemen interaktif. Karena itu input dan kotak unggah memakai `garis-input`.

---

## 3. Tipografi

| Peran | Huruf | Alasan |
|---|---|---|
| Teks, label, tombol, angka | **Plus Jakarta Sans** (400, 500, 600, 700) | Dibuat studio Tokotype di Jakarta, terbaca baik di HP, terasa lokal dan modern |
| Judul dan nomor pelat | **Fraunces** (600) | Serif bernuansa papan nama penginapan, memberi kehangatan pada judul |

Keduanya tersedia gratis di Google Fonts dan dimuat lewat `next/font/google`.

**Skala:**

| Gaya | Huruf | Ukuran / tinggi baris | Contoh pemakaian |
|---|---|---|---|
| `judul-1` | Fraunces 600 | 30 / 36 | Judul halaman: "3 kamar masih kosong", "Dashboard Kamar" |
| `judul-sapaan` | Fraunces 600 | 26 / 32 | "Halo, [Nama]" di beranda penghuni |
| `judul-2` | Fraunces 600 | 22 / 28 | "Kamar A3", "Pesan kamar A3" |
| `judul-3` | Fraunces 600 | 20 / 26 | Judul seksi: "Pengumuman", "Kamar lainnya" |
| `judul-panel` | Fraunces 600 | 18 / 24 | "Perlu tindakan", "Semua kamar" |
| `nominal-besar` | Fraunces 600 | 30 / 36 | Nominal tagihan di kartu tagihan |
| `harga` | Jakarta 700 | 20 (kartu) / 24 (detail) | "Rp [harga]" |
| `isi` | Jakarta 400 | 15 / 22 | Paragraf, isi pengumuman |
| `label` | Jakarta 600 | 14 / 20 | Label input, judul baris |
| `tombol` | Jakarta 600 | 15 / 20 | Tombol utama dan sekunder |
| `meta` | Jakarta 400 | 13 / 19 | Tanggal, fasilitas, keterangan |
| `chip` | Jakarta 600 | 12 / 16 | Chip status |

Aturan:

- Ukuran minimum di aplikasi 12 px. Isi input minimal 16 px di HP supaya browser iOS tidak zoom otomatis.
- Nominal uang memakai `font-variant-numeric: tabular-nums` agar digit sejajar di tabel dan laporan.
- Tidak ada label huruf kapital dengan jarak huruf lebar. Label grup sidebar ditulis biasa: "Operasional", bukan "OPERASIONAL".
- Fraunces tidak dipakai untuk paragraf, tombol, atau label.

---

## 4. Ruang, Radius, Garis, Elevasi

**Skala spasi (px):** 4, 8, 12, 16, 20, 24, 32.

| Tempat | Nilai |
|---|---|
| Padding halaman HP | 16 |
| Jarak antar seksi di HP | 18 sampai 20 |
| Padding isi kartu | 16 |
| Padding konten admin desktop | 32, jarak antar blok 22 |
| Jarak antar ubin kamar | 12 |

**Radius:**

| Elemen | Radius |
|---|---|
| Kartu, panel, ubin kamar | 14 |
| Tombol, input, kotak unggah, wadah segmen | 10 |
| Chip status, chip fasilitas, menu aktif sidebar | 6 |
| Pelat nomor kamar | penuh (pil), satu-satunya elemen berbentuk pil |

**Garis:** 1 px `garis` untuk kartu dan pembatas baris; 1 px `garis-input` untuk input; 2 px `danger` untuk ubin kamar yang punya komplain aktif.

**Elevasi:** semua permukaan rata, tanpa bayangan. Bayangan hanya untuk dialog dan menu yang melayang di atas konten, sebagai penanda lapisan. Pengecualian: kertas di mading landing page memakai bayangan geser tanpa kabur, supaya terbaca sebagai kertas tempel.

**Breakpoint (mobile-first):**

| Lebar | Perilaku |
|---|---|
| Di bawah 640 | Satu kolom, kecuali kartu kamar publik dua kolom. Penghuni memakai navigasi bawah |
| 640 ke atas (`sm`) | Kartu kamar publik tetap dua kolom, isi kartu lebih lega |
| 1024 ke atas (`lg`) | Admin menampilkan sidebar tetap; kartu kamar publik tiga kolom; lebar konten publik maksimal 1120 |

---

**Landing page** memakai bentuk yang lebih bebas (lingkaran, lengkung, jendela, label gantung, layar HP, kertas tempel) beserta gambar SVG sebaris, supaya tiap bagian punya bentuk sendiri. Latarnya bermotif kos samar (kunci, pintu, pelat, tetes keran) dengan pita `segmen` bertepi gelombang yang berselang-seling. Aturan radius di atas tetap berlaku di halaman lain.

---

## 5. Motif Identitas: Pelat Nomor Kamar

Nomor kamar selalu tampil sebagai pelat kuningan: latar `kuningan`, tepi 1 px `kuningan-garis`, radius pil, huruf Fraunces 600 warna `tinta`.

| Ukuran | Huruf | Padding | Dipakai di |
|---|---|---|---|
| Kecil | 16 | 4 × 12 | Kartu kamar, ubin dashboard, baris "Perlu tindakan" |
| Besar | 22 | 8 × 18 | Judul detail kamar |

Pelat **tidak** dipakai untuk label lain, supaya maknanya tetap "ini nomor kamar".

---

## 6. Komponen

### 6.1 Tombol

| Varian | Tampilan | Pemakaian |
|---|---|---|
| Utama | Latar `brand`, teks putih, hover `brand-hover` | Satu per layar: "Pesan lewat WhatsApp", "Unggah bukti bayar", "Terima pembayaran" |
| Sekunder | Latar `permukaan`, tepi `garis-input`, teks `tinta` | "Buat komplain baru", "Buka komplain", "Lihat tagihan" |
| Bahaya | Latar `danger`, teks putih | Aksi merusak yang dikonfirmasi lewat dialog: "Nonaktifkan akun", "Hapus kamar" |
| Tautan | Teks `brand` 600, tanpa latar | "Lihat semua", "Kembali", "Masuk" |

- Tinggi minimal 44 px di HP (`h-11`). Ukuran kecil 36 px (`h-9`) hanya boleh di baris tabel admin desktop.
- Label tombol menyebut aksinya ("Lihat kamar A3"), bukan "Klik di sini" atau "Selengkapnya".
- Tanpa ikon panah dekoratif.
- Keadaan nonaktif dan memuat: tombol tetap terbaca, teks berubah ("Mengirim..."), dan tidak bisa ditekan dua kali.

### 6.2 Input dan formulir

- Tinggi 48 px, radius 10, latar `permukaan`, tepi `garis-input`, isi 16 px.
- Label di atas input (Jakarta 600 14). Placeholder hanya contoh format, misalnya "08xxxxxxxxxx" atau "Nama sesuai KTP", dan tidak menggantikan label.
- Galat ditulis di bawah input dengan warna `danger` dan dihubungkan lewat `aria-describedby`. Tepi input ikut berubah `danger`.
- Kotak unggah: tepi putus-putus `garis-input`, judul "Unggah bukti transfer", dan keterangan batas file "Foto JPG, PNG, WEBP atau PDF, maksimal 5 MB". Setelah file dipilih, tampilkan nama file dan tombol "Ganti file".

### 6.3 Chip status

Radius 6, padding 3 × 9, Jakarta 600 12, pasangan warna dari §2.1. Teks chip selalu nama statusnya. Pemetaan:

| Domain | Status di data | Teks chip | Warna |
|---|---|---|---|
| Kamar | `KOSONG` | Kosong | ok |
| | `TERBOOKING` | Terbooking | warn |
| | `TERISI` | Terisi | netral |
| Pembayaran | `BELUM_BAYAR` | Belum bayar | danger |
| | `MENUNGGU_VERIFIKASI` | Menunggu verifikasi | warn |
| | `LUNAS` | Lunas | ok |
| Komplain | `DITERIMA` | Diterima | netral |
| | `DIPROSES` | Diproses | warn |
| | `SELESAI` | Selesai | ok |

Status booking (`MENUNGGU`, `DISETUJUI`, `DITOLAK`) tidak punya chip: sejak CR-01 booking terjadi di WhatsApp dan aplikasi hanya mencatat status kamar Terbooking.

### 6.4 Kartu kamar (publik)

Dipakai untuk kamar **kosong** di daftar kamar dan bagian "Kamar kosong lainnya" di detail kamar. Bentuknya kartu produk: seluruh kartu adalah satu tautan ke detail kamar, tanpa tombol di dalamnya. Dua kolom sejak HP.

1. Foto rasio 4:3, dengan pelat nomor kecil di pojok kiri atas (jarak 8 di HP, 12 mulai `sm`). Jika foto lebih dari satu, label "[n] foto" di pojok kanan bawah.
2. Judul "Kamar AC" atau "Kamar Non-AC" (Jakarta 600 16, 15 di HP). Status "Kosong" tidak ditulis karena semua kartu kamar kosong.
3. Ukuran dan luas, misalnya "3 × 3,5 m · 10,5 m²" (`meta`, `redup`), atau "Ukuran belum diisi".
4. Fasilitas: mulai `sm` tiga chip fasilitas (radius 6, `latar`) ditambah "+[n] lainnya"; di HP teks dua baris dipisah titik tengah.
5. Di dasar kartu, dipisah garis: harga "Rp [harga]" (Jakarta 700 20, 18 di HP) diikuti "/ bulan" (`redup`).

Hover hanya mengganti warna garis kartu dan warna judul (150 ms). Tanpa bayangan dan tanpa zoom foto. Fokus keyboard menampilkan outline `brand` di seluruh kartu.

Di atas daftar ada filter tipe (§6.7) dan pilihan urutan (Nomor kamar, Harga termurah, Harga termahal), lalu keterangan "Menampilkan 1 sampai 12 dari 31 kamar".

Kamar terbooking dan terisi tidak dijadikan kartu. Keduanya cukup disebut di seksi "Kamar lainnya" sebagai teks, misalnya "Sudah dipesan: A5, B4".

### 6.5 Ubin kamar (dashboard admin)

Lebar 154 px dalam grid yang membungkus otomatis, radius 14, padding 12, semua ubin setinggi ubin tertinggi. Isinya:

1. Pelat nomor dan tipe (AC/Non-AC).
2. Chip status kamar.
3. Nama penghuni. Untuk kamar kosong ditulis "Belum ada penghuni".
4. Status bayar bulan berjalan, misalnya "Bayar: Lunas" atau "Bayar: Belum bayar". Untuk kamar terbooking: "Kamar sudah dipesan, penghuni belum dicatat." (tidak ada DP sejak CR-01).
5. Jika ada komplain aktif: tepi 2 px `danger` dan teks "Komplain aktif". Warna tidak boleh jadi satu-satunya penanda.

Legenda di atas grid: chip Kosong, Terbooking, Terisi, dan contoh tepi "Komplain aktif".

Foto KTP tidak pernah tampil di ubin. Di detail penghuni, foto KTP hanya dikirim server untuk Pemilik.

### 6.6 Panel "Perlu tindakan" (dashboard admin)

Daftar pekerjaan yang menunggu, diurutkan dari yang paling lama menunggu. Panel ini titik fokus dashboard.

- **Kepala:** judul "Perlu tindakan", jumlah total dalam lencana gelap, dan keterangan urutan.
- **Setiap baris:**
  - kolom angka selebar 36 px, diwarnai sesuai jenis (warn untuk bukti bayar yang menunggu, danger untuk komplain dan tagihan),
  - judul dan meta,
  - pelat nomor kamar terkait,
  - tombol di kolom kanan selebar 150 px.
- **Semua tombol sekunder.** Rencana awal tombol utama "Verifikasi DP" gugur oleh CR-01 (tidak ada DP).
- **Penjaga Kos** tidak melihat baris bukti bayar, karena verifikasi hanya untuk Pemilik.
- **Keadaan kosong:** "Semua beres. Tidak ada yang menunggu tindakan."

### 6.7 Filter segmen

Wadah `segmen` radius 10 dan padding 4. Opsi aktif memakai latar `permukaan` dan teks 700; opsi lain teks `redup` 500. Setiap opsi minimal 44 px tinggi. Contoh di daftar kamar: "Semua tipe", "AC", "Non-AC".

### 6.8 Navigasi

| Area | Bentuk |
|---|---|
| Publik | Header: nama kos "Zanjabila Kos" (Fraunces, `brand`) dan tautan "Masuk". Di halaman detail: "Kembali" di kiri. Header menempel di atas layar: di posisi paling atas berlatar `brand` dengan teks putih (menyatu dengan kepala halaman), setelah digulir kembali ke `permukaan`. |
| Penghuni (HP) | Navigasi bawah tetap dengan empat tab: Beranda, Tagihan, Komplain, Profil. Tab aktif: teks `brand` 700 dan garis 3 px di bawahnya. |
| Penghuni (desktop) | Tab yang sama di header atas. Header penghuni, seperti header publik, berlatar `brand` di posisi paling atas dan `permukaan` setelah digulir. |
| Login | Seluruh layar berlatar `brand`: judul dan tiga pintu (pintu tengah terbuka) di kiri, kartu form di kanan. Di HP berurutan: judul, form, pintu. |
| Admin | Sidebar `brand` dengan teks putih dan ikon per menu; grup Operasional, Keuangan, Pengaturan sesuai `MENU_ADMIN` di `src/config/navigation.ts`. Menu aktif: pil `permukaan`, teks `brand` 700. Di bawah `lg`: header `brand` dengan tombol menu. Kepala halaman memakai `.kepala-admin` (dipisah garis putus-putus dari isi, tanpa bidang warna). Kartu radius 20. Tanpa animasi. |

**Kepala halaman penghuni:** setiap halaman `/penghuni` dibuka dengan bidang `brand` selebar layar (komponen `HalamanPenghuni`), senada dengan halaman publik: judul, keterangan, tautan kembali, dan pelat kamar atau tombol utama. Kartu pertama menumpang di tepi bawahnya. Motif latar dan bentuk hias landing page tidak dipakai di sini.

Menu yang halamannya belum dibangun tidak boleh mengarah ke halaman kosong. Sembunyikan menu itu, atau tampilkan sebagai teks nonaktif "Segera hadir" yang tidak bisa diklik.

Tidak ada logo gambar. Nama kos ditulis sebagai teks sampai pemilik memberi logo resmi.

### 6.9 Kartu tagihan (beranda penghuni)

- **Lunas** ditandai cap bergaris ganda seperti di kuitansi, sebagai pengganti chip.
- Bingkai foto kamar yang kosong atau gagal dimuat menampilkan gambar pintu (`LatarFoto`).
- Detail kamar kosong di HP punya bar harga dan tombol pesan yang menempel di bawah.

- **Isi:** judul "Tagihan Desember" dan chip status, nominal (`nominal-besar`), "Jatuh tempo [tanggal]", lalu tombol utama "Unggah bukti bayar".
- **Menunggu verifikasi:** tombol diganti teks "Bukti sudah dikirim, menunggu pemeriksaan pemilik."
- **Lunas:** tampilkan "Lunas" dan tanggal verifikasi, tanpa tombol.

### 6.10 Daftar, tabel, dan dialog (admin)

- Tabel admin: kolom yang menentukan keputusan ditaruh paling kiri (nomor kamar, status), aksi di kolom paling kanan. Tidak ada menu titik tiga berisi aksi yang belum ada.
- Di bawah `lg`, baris tabel berubah jadi kartu bertumpuk.
- Dialog: judul berisi aksinya ("Hapus kamar A5?"), tombol konfirmasi menyebut aksinya, bisa ditutup dengan Escape, dan fokus kembali ke tombol pembuka setelah ditutup.

### 6.11 Placeholder foto

Latar `foto` dengan teks `redup` "[foto kamar]". Placeholder ini hanya untuk desain dan data contoh. Di aplikasi, kamar tanpa foto menampilkan "Foto belum diunggah", bukan gambar stok.

---

## 7. Daftar Layar

Layar bertanda ✔ sudah digambar di Figma Opsi A. Layar lain dibuat dengan komponen yang sama.

| Area | Layar | Isi utama | Figma |
|---|---|---|---|
| Publik | Landing (`/`) | Kamar kosong, cara memesan, ringkasan layanan penghuni | |
| | Daftar kamar | Judul jumlah kamar kosong, filter tipe, kartu kamar kosong, kamar lainnya | ✔ |
| | Detail kamar + tombol WhatsApp | Foto, pelat besar, harga, fasilitas, tombol "Pesan lewat WhatsApp" (CR-01; Figma masih menggambar form booking dan unggah DP) | ✔ |
| Akun | Masuk | Email dan kata sandi, pesan galat yang jelas | |
| Penghuni | Beranda | Kartu tagihan, pengumuman terbaru, komplain saya, navigasi bawah | ✔ |
| | Tagihan + unggah bukti | Tagihan berjalan dan formulir unggah | |
| | Riwayat bayar | Daftar pembayaran per bulan beserta status | |
| | Komplain: daftar, buat, detail | Jenis kamar atau umum, foto, riwayat status | |
| | Pengumuman | Daftar pengumuman, terbaru di atas | |
| | Profil + ganti kata sandi | Data diri yang boleh dilihat, ganti kata sandi | |
| Admin | Dashboard kamar | Panel "Perlu tindakan" dan papan ubin kamar | ✔ |
| | Kamar: daftar, tambah/ubah, detail | Data kamar, foto, status | |
| | Penghuni: daftar, tambah, detail | Data penghuni; foto KTP/KTM hanya untuk Pemilik | |
| | Pembayaran: antrean verifikasi, riwayat | Pratinjau bukti, verifikasi | |
| | Komplain + ubah status | Daftar per kamar dan umum, ubah status | |
| | Pengumuman | Tulis dan daftar pengumuman | |
| | Pemasukan dan pengeluaran | Catat per kategori dan nominal | |
| | Laporan bulanan | Rekap, daftar penunggak, unduh PDF/Excel | |
| | Akun pengguna | Buat akun, reset, nonaktifkan | |
| | Akun saya | Ganti kata sandi | |

---

## 8. Keadaan Layar

Setiap layar yang menampilkan data wajib punya keadaan kosong, memuat, dan galat. Pesannya menyebut penyebab dan langkah berikutnya, bukan sekadar "Tidak ada data".

| Keadaan | Pola | Contoh teks |
|---|---|---|
| Kosong, pertama kali | Satu kalimat penjelasan dan satu tombol yang mengisinya | Admin kamar: "Belum ada kamar. Tambahkan kamar pertama agar tampil di halaman publik." [Tambah kamar] |
| Kosong, karena filter | Sebut filternya dan cara mengembalikan | "Tidak ada kamar Non-AC yang kosong." [Tampilkan semua tipe] |
| Kosong, publik | Jujur dan beri kontak | "Semua kamar sedang terisi. Hubungi pengelola di [nomor WhatsApp] untuk info kamar berikutnya." |
| Memuat | Teks menu yang diklik berkedip pelan sampai halamannya siap, dan teks untuk pembaca layar (`LabelMenu`). Tanpa `loading.tsx`, lihat ATURAN-KODE §7 | "Pembayaran (sedang dimuat)" |
| Galat | Apa yang gagal dan apa yang bisa dilakukan | "Daftar kamar gagal dimuat. Periksa koneksi lalu coba lagi." [Coba lagi] |
| Galat unggah | Sebut batasnya | "File lebih dari 5 MB. Pilih file yang lebih kecil." |
| Tidak berhak | Jelaskan tanpa membuka data | "Halaman ini hanya untuk Pemilik." |
| Berhasil | Pesan singkat di tempat aksi, ditutup otomatis | "Status kamar A5 sekarang Terbooking." |

Keadaan ini belum digambar di Figma. Gambar bersama layar lengkap, minimal untuk daftar kamar, dashboard kamar, tagihan, dan formulir unggah.

---

## 9. Aksesibilitas

- **Fokus keyboard:** cincin 2 px `brand` dengan jarak 2 px dari elemen, di semua elemen interaktif (`focus-visible`). Kontras cincin terhadap latar minimal 6,6:1. Outline tidak boleh dihapus tanpa pengganti.
- **Urutan Tab** mengikuti urutan visual. Dialog mengunci fokus di dalamnya dan bisa ditutup dengan Escape.
- **Target sentuh** minimal 44 × 44 px di HP, termasuk tautan teks seperti "Lihat semua" dan "Masuk".
- **Status bukan hanya warna:** chip selalu berteks, dan komplain aktif ditulis "Komplain aktif", tidak hanya tepi merah.
- **Gambar:** foto kamar memakai `alt` "Foto kamar A3, [urutan] dari [jumlah]". Bukti bayar di admin memakai `alt` "Bukti bayar [nama], [periode]".
- **Bahasa dokumen** `lang="id"`. Nominal dibacakan sebagai angka biasa, tanpa singkatan "rb" atau "jt".
- **Form:** label terhubung dengan input. Galat diumumkan lewat `aria-live="polite"` pada ringkasan galat.

---

## 10. Gerak

Sesuai MOTION 2:

| Boleh | Durasi | Tujuan |
|---|---|---|
| Transisi warna hover dan tekan | 150 ms | Memberi tahu elemen bisa ditekan |
| Dialog dan menu muncul (fade + geser 4 px) | 150 sampai 200 ms | Menunjukkan lapisan baru |
| Pesan berhasil masuk dan keluar | 200 ms | Memberi tahu aksi selesai |
| Seksi halaman masuk berurutan (fade + naik 36 px + membesar dari 96%), sekali per halaman, tidak di admin | 650 ms, jeda 120 ms | Menuntun mata dari judul ke isi |
| Foto kartu kamar membesar 5% saat hover | 300 ms | Memberi tahu kartu bisa diklik |
| Pintu 404 terbuka dan gembok 403 bergoyang, sekali | 700 sampai 900 ms | Menggambarkan penyebab halaman tidak bisa dibuka |
| Landing: pintu hero naik bergantian dan teks masuk dari kiri | 800 sampai 900 ms | Memberi kesan pertama yang hidup |
| Landing: pintu hero berayun saat disorot | 500 ms | Mengajak penasaran isi kamar |
| Landing: bagian di bawah hero muncul mengikuti guliran | mengikuti gulir | Menuntun pembacaan dari atas ke bawah |

- **Tidak boleh:** animasi berulang, parallax, atau efek melayang. Efek muncul saat menggulir hanya di landing page.
- **`prefers-reduced-motion: reduce`:** semua transisi dimatikan, kecuali perubahan warna instan.

---

## 11. Gaya Bahasa

- Penghuni dan calon penghuni disapa "kamu". Di layar admin, kalimat perintah netral tanpa sapaan.
- Uang ditulis "Rp1.500.000" (tanpa spasi, titik ribuan). Placeholder desain: "Rp [harga]".
- Tanggal ditulis "9 Des 2026" di daftar dan "9 Desember 2026" di detail.
- Status ditulis persis seperti tabel §6.3.
- Tidak memakai em dash, emoji, atau kata klise seperti "solusi terbaik", "mudah dan cepat", atau "revolusioner".
- Tombol menyebut aksi spesifik: "Pesan lewat WhatsApp", "Unggah bukti bayar", "Terima pembayaran".

---

## 12. Yang Tidak Dipakai

| Tidak dipakai | Alasan |
|---|---|
| Gradien, glow, glassmorphism | Bukan bagian identitas jahe dan krem; hanya menambah gaya tanpa fungsi |
| Bayangan di kartu | Semua permukaan rata; bayangan hanya untuk lapisan melayang |
| Bentuk pil di tombol, input, kartu | Pil khusus pelat nomor kamar |
| Ikon dari pustaka bawaan sebagai dekorasi | Label teks sudah cukup. Ikon hanya untuk aksi yang jelas (unggah, kembali, tutup), digambar sebagai SVG sebaris. Saat ini: kembali, unggah foto, dan panah "bisa dibuka" pada daftar |
| Statistik, testimoni, atau angka contoh di halaman publik | Tidak ada data asli; melanggar prinsip data jujur |
| Ilustrasi stok | Foto kamar asli lebih berguna untuk calon penghuni |
| Mode gelap | Tidak ada kebutuhan di charter. Jika ditambah nanti, kedua mode harus diperiksa kontrasnya |

---

## 13. Penerapan ke Kode

Daftar perubahan yang dibutuhkan agar aplikasi mengikuti dokumen ini.

- [x] `src/app/globals.css`: token §2.1, latar `body` `latar`, teks `tinta`. Skala `neutral` Tailwind diganti nada krem agar halaman lama ikut palet.
- [x] `src/app/layout.tsx`: `Plus_Jakarta_Sans` (400, 500, 600, 700) dan `Fraunces` (600), `--font-display` untuk judul.
- [x] `src/components/ui/Button.tsx`: radius 10, tombol sekunder memakai tepi `garis-input`.
- [x] `src/components/ui/Input.tsx` (juga Select, Textarea): tinggi 48, radius 10, tepi `garis-input`, placeholder `redup`, cincin fokus solid `brand`.
- [x] Komponen: `PelatKamar`, `Chip` (status; pemetaan §6.3 di tiap modul), kotak unggah (di `FormUnggahBukti` dan `FormKomplain`), `KeadaanGalat`, `LabelMenu` (keadaan memuat), `FilterSegmen` (berbasis tautan, dipakai di `/admin/komplain`).
- [x] `UbinKamar` dan legenda (di `features/dashboard/components/PapanKamar.tsx`) dan `PanelPerluTindakan` di `/admin/dashboard`. Di panel, bukti bayar memakai angka `warn` (menunggu keputusan pemilik). Detail kamar dibuka di dialog; foto identitas di dialog itu tampil statis, bukan galeri, karena dialog di dalam dialog ikut menutup induknya.
- [ ] Komponen yang belum: `KartuKamar`, `KeadaanKosong` (dibuat bersama halaman kamar publik).
- [x] Navigasi penghuni empat tab (Beranda, Tagihan, Komplain, Profil) sesuai §6.8.
- [x] `AdminShell` dan `MobileNav`: menu aktif `segmen` + `brand` 700; nama "Zanjabila Kos" memakai Fraunces. Shell penghuni dengan navigasi bawah.
- [ ] Halaman lama (kamar, penghuni, akun pengguna, login, kamar publik) belum memakai `PelatKamar`, kartu kamar, dan radius 14 untuk kartu.

---

## 14. Hal Terbuka

| No | Hal | Siapa |
|---|---|---|
| D1 | Foto kamar asli dari pemilik. Desain bergantung pada foto yang terang dan rapi | Pemilik kos, BA |
| D2 | Logo resmi. Sampai ada, nama kos ditulis sebagai teks | Pemilik kos |
| D3 | Keadaan kosong, memuat, galat, dan fokus belum digambar di Figma | UI/UX (Fitra) |
| D4 | Layar selain empat layar kunci belum digambar | UI/UX (Fitra) |
| D5 | Persetujuan desain oleh pengelola (WBS 1.2.5) | PM, UI/UX |
| D6 | Teks yang bergantung pada keputusan bisnis: jatuh tempo (PRD Q6). Nominal DP dan booking ditolak tidak berlaku sejak CR-01 | BA, Pemilik kos |

---

## Riwayat Revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 9 Desember 2026 | Versi awal dari Opsi A · Jahe Hangat |
| 1.1 | 9 Desember 2026 | §13 diperbarui: token, font, komponen dasar, dan shell sudah diterapkan ke kode |
| 1.2 | 9 Desember 2026 | §13: `FilterSegmen` dan tab Komplain penghuni diterapkan |
| 1.3 | 9 Desember 2026 | §13: `UbinKamar` dan `PanelPerluTindakan` diterapkan di dashboard kamar |
