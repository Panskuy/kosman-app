-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TipeKamar" AS ENUM ('AC', 'NON_AC');

-- CreateEnum
CREATE TYPE "StatusKamar" AS ENUM ('KOSONG', 'TERBOOKING', 'TERISI');

-- CreateEnum
CREATE TYPE "JenisIdentitas" AS ENUM ('KTP', 'KTM');

-- CreateEnum
CREATE TYPE "StatusBooking" AS ENUM ('MENUNGGU', 'DISETUJUI', 'DITOLAK', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "StatusTagihan" AS ENUM ('BELUM_BAYAR', 'MENUNGGU_VERIFIKASI', 'LUNAS');

-- CreateEnum
CREATE TYPE "StatusPembayaran" AS ENUM ('MENUNGGU', 'DITERIMA', 'DITOLAK');

-- CreateEnum
CREATE TYPE "JenisKomplain" AS ENUM ('KAMAR', 'UMUM');

-- CreateEnum
CREATE TYPE "StatusKomplain" AS ENUM ('DITERIMA', 'DIPROSES', 'SELESAI');

-- CreateEnum
CREATE TYPE "JenisTransaksi" AS ENUM ('PEMASUKAN', 'PENGELUARAN');

-- CreateEnum
CREATE TYPE "TipeNotifikasi" AS ENUM ('BOOKING_BARU', 'PEMBAYARAN_BARU', 'PEMBAYARAN_DIVERIFIKASI', 'PENGINGAT_TAGIHAN', 'KOMPLAIN_BARU', 'STATUS_KOMPLAIN', 'PENGUMUMAN');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "role" TEXT DEFAULT 'penghuni',
    "banned" BOOLEAN DEFAULT false,
    "banReason" TEXT,
    "banExpires" TIMESTAMP(3),

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "impersonatedBy" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kamar" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "tipe" "TipeKamar" NOT NULL,
    "harga" INTEGER NOT NULL,
    "fasilitas" TEXT[],
    "deskripsi" TEXT,
    "status" "StatusKamar" NOT NULL DEFAULT 'KOSONG',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kamar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "foto_kamar" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kamarId" TEXT NOT NULL,

    CONSTRAINT "foto_kamar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penghuni" (
    "id" TEXT NOT NULL,
    "noHp" TEXT NOT NULL,
    "jenisIdentitas" "JenisIdentitas" NOT NULL,
    "fotoIdentitasPath" TEXT NOT NULL,
    "kontakDaruratNama" TEXT NOT NULL,
    "kontakDaruratHp" TEXT NOT NULL,
    "kontakDaruratHubungan" TEXT,
    "tanggalMasuk" DATE NOT NULL,
    "tanggalKeluar" DATE,
    "hariJatuhTempo" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "kamarId" TEXT,

    CONSTRAINT "penghuni_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "noHp" TEXT NOT NULL,
    "email" TEXT,
    "rencanaTanggalMasuk" DATE NOT NULL,
    "nominalDp" INTEGER NOT NULL,
    "buktiDpPath" TEXT NOT NULL,
    "status" "StatusBooking" NOT NULL DEFAULT 'MENUNGGU',
    "catatan" TEXT,
    "alasanPenolakan" TEXT,
    "diprosesPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "kamarId" TEXT NOT NULL,
    "diprosesOlehId" TEXT,
    "penghuniId" TEXT,

    CONSTRAINT "booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tagihan" (
    "id" TEXT NOT NULL,
    "tahun" INTEGER NOT NULL,
    "bulan" INTEGER NOT NULL,
    "nominal" INTEGER NOT NULL,
    "jatuhTempo" DATE NOT NULL,
    "status" "StatusTagihan" NOT NULL DEFAULT 'BELUM_BAYAR',
    "pengingatTerkirimPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "penghuniId" TEXT NOT NULL,

    CONSTRAINT "tagihan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pembayaran" (
    "id" TEXT NOT NULL,
    "nominal" INTEGER NOT NULL,
    "buktiPath" TEXT NOT NULL,
    "status" "StatusPembayaran" NOT NULL DEFAULT 'MENUNGGU',
    "alasanPenolakan" TEXT,
    "diverifikasiPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tagihanId" TEXT NOT NULL,
    "diverifikasiOlehId" TEXT,

    CONSTRAINT "pembayaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "komplain" (
    "id" TEXT NOT NULL,
    "jenis" "JenisKomplain" NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "status" "StatusKomplain" NOT NULL DEFAULT 'DITERIMA',
    "selesaiPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "kamarId" TEXT,
    "pelaporId" TEXT NOT NULL,

    CONSTRAINT "komplain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "foto_komplain" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "komplainId" TEXT NOT NULL,

    CONSTRAINT "foto_komplain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riwayat_komplain" (
    "id" TEXT NOT NULL,
    "status" "StatusKomplain" NOT NULL,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "komplainId" TEXT NOT NULL,
    "olehId" TEXT NOT NULL,

    CONSTRAINT "riwayat_komplain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengumuman" (
    "id" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "penulisId" TEXT NOT NULL,

    CONSTRAINT "pengumuman_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kategori_keuangan" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jenis" "JenisTransaksi" NOT NULL,
    "kode" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "kategori_keuangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaksi_keuangan" (
    "id" TEXT NOT NULL,
    "jenis" "JenisTransaksi" NOT NULL,
    "nominal" INTEGER NOT NULL,
    "tanggal" DATE NOT NULL,
    "keterangan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "kategoriId" TEXT NOT NULL,
    "dicatatOlehId" TEXT NOT NULL,
    "pembayaranId" TEXT,
    "bookingId" TEXT,

    CONSTRAINT "transaksi_keuangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id" TEXT NOT NULL,
    "tipe" "TipeNotifikasi" NOT NULL,
    "judul" TEXT NOT NULL,
    "pesan" TEXT NOT NULL,
    "tautan" TEXT,
    "dibacaPada" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "kamar_nomor_key" ON "kamar"("nomor");

-- CreateIndex
CREATE INDEX "kamar_status_idx" ON "kamar"("status");

-- CreateIndex
CREATE INDEX "foto_kamar_kamarId_idx" ON "foto_kamar"("kamarId");

-- CreateIndex
CREATE UNIQUE INDEX "penghuni_userId_key" ON "penghuni"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "penghuni_kamarId_key" ON "penghuni"("kamarId");

-- CreateIndex
CREATE UNIQUE INDEX "booking_penghuniId_key" ON "booking"("penghuniId");

-- CreateIndex
CREATE INDEX "booking_kamarId_status_idx" ON "booking"("kamarId", "status");

-- CreateIndex
CREATE INDEX "booking_status_idx" ON "booking"("status");

-- CreateIndex
CREATE INDEX "tagihan_status_jatuhTempo_idx" ON "tagihan"("status", "jatuhTempo");

-- CreateIndex
CREATE UNIQUE INDEX "tagihan_penghuniId_tahun_bulan_key" ON "tagihan"("penghuniId", "tahun", "bulan");

-- CreateIndex
CREATE INDEX "pembayaran_tagihanId_idx" ON "pembayaran"("tagihanId");

-- CreateIndex
CREATE INDEX "pembayaran_status_idx" ON "pembayaran"("status");

-- CreateIndex
CREATE INDEX "komplain_kamarId_status_idx" ON "komplain"("kamarId", "status");

-- CreateIndex
CREATE INDEX "komplain_jenis_status_idx" ON "komplain"("jenis", "status");

-- CreateIndex
CREATE INDEX "komplain_pelaporId_idx" ON "komplain"("pelaporId");

-- CreateIndex
CREATE INDEX "foto_komplain_komplainId_idx" ON "foto_komplain"("komplainId");

-- CreateIndex
CREATE INDEX "riwayat_komplain_komplainId_idx" ON "riwayat_komplain"("komplainId");

-- CreateIndex
CREATE INDEX "pengumuman_createdAt_idx" ON "pengumuman"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "kategori_keuangan_kode_key" ON "kategori_keuangan"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "kategori_keuangan_nama_jenis_key" ON "kategori_keuangan"("nama", "jenis");

-- CreateIndex
CREATE UNIQUE INDEX "transaksi_keuangan_pembayaranId_key" ON "transaksi_keuangan"("pembayaranId");

-- CreateIndex
CREATE UNIQUE INDEX "transaksi_keuangan_bookingId_key" ON "transaksi_keuangan"("bookingId");

-- CreateIndex
CREATE INDEX "transaksi_keuangan_tanggal_idx" ON "transaksi_keuangan"("tanggal");

-- CreateIndex
CREATE INDEX "transaksi_keuangan_jenis_tanggal_idx" ON "transaksi_keuangan"("jenis", "tanggal");

-- CreateIndex
CREATE INDEX "transaksi_keuangan_kategoriId_idx" ON "transaksi_keuangan"("kategoriId");

-- CreateIndex
CREATE INDEX "notifikasi_userId_dibacaPada_idx" ON "notifikasi"("userId", "dibacaPada");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "foto_kamar" ADD CONSTRAINT "foto_kamar_kamarId_fkey" FOREIGN KEY ("kamarId") REFERENCES "kamar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penghuni" ADD CONSTRAINT "penghuni_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penghuni" ADD CONSTRAINT "penghuni_kamarId_fkey" FOREIGN KEY ("kamarId") REFERENCES "kamar"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_kamarId_fkey" FOREIGN KEY ("kamarId") REFERENCES "kamar"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_diprosesOlehId_fkey" FOREIGN KEY ("diprosesOlehId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_penghuniId_fkey" FOREIGN KEY ("penghuniId") REFERENCES "penghuni"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tagihan" ADD CONSTRAINT "tagihan_penghuniId_fkey" FOREIGN KEY ("penghuniId") REFERENCES "penghuni"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_tagihanId_fkey" FOREIGN KEY ("tagihanId") REFERENCES "tagihan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_diverifikasiOlehId_fkey" FOREIGN KEY ("diverifikasiOlehId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "komplain" ADD CONSTRAINT "komplain_kamarId_fkey" FOREIGN KEY ("kamarId") REFERENCES "kamar"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "komplain" ADD CONSTRAINT "komplain_pelaporId_fkey" FOREIGN KEY ("pelaporId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "foto_komplain" ADD CONSTRAINT "foto_komplain_komplainId_fkey" FOREIGN KEY ("komplainId") REFERENCES "komplain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riwayat_komplain" ADD CONSTRAINT "riwayat_komplain_komplainId_fkey" FOREIGN KEY ("komplainId") REFERENCES "komplain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riwayat_komplain" ADD CONSTRAINT "riwayat_komplain_olehId_fkey" FOREIGN KEY ("olehId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengumuman" ADD CONSTRAINT "pengumuman_penulisId_fkey" FOREIGN KEY ("penulisId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi_keuangan" ADD CONSTRAINT "transaksi_keuangan_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "kategori_keuangan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi_keuangan" ADD CONSTRAINT "transaksi_keuangan_dicatatOlehId_fkey" FOREIGN KEY ("dicatatOlehId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi_keuangan" ADD CONSTRAINT "transaksi_keuangan_pembayaranId_fkey" FOREIGN KEY ("pembayaranId") REFERENCES "pembayaran"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi_keuangan" ADD CONSTRAINT "transaksi_keuangan_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
