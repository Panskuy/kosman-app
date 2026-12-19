/**
 * Data awal minimum agar aplikasi bisa dipakai:
 * 1. Akun Pemilik pertama (dari env SEED_PEMILIK_*)
 * 2. Kategori keuangan default
 *
 * Aman dijalankan berulang (idempotent). Jalankan: npm run db:seed
 */
import { auth } from "@/server/auth/auth";
import { prisma } from "@/server/db/prisma";

// Kategori dengan `kode` dipakai otomatis oleh sistem (jangan dihapus).
// Kategori lain hanya contoh; finalnya ditetapkan bersama pemilik (asumsi charter §4.6).
const KATEGORI_DEFAULT = [
  { nama: "Sewa Bulanan", jenis: "PEMASUKAN", kode: "SEWA" },
  { nama: "Deposit / DP", jenis: "PEMASUKAN", kode: "DEPOSIT" },
  { nama: "Pemasukan Lain", jenis: "PEMASUKAN", kode: "PEMASUKAN_LAIN" },
  { nama: "Servis AC", jenis: "PENGELUARAN", kode: null },
  { nama: "Listrik & Air", jenis: "PENGELUARAN", kode: null },
  { nama: "Perbaikan Fasilitas", jenis: "PENGELUARAN", kode: null },
  { nama: "Pengeluaran Lain", jenis: "PENGELUARAN", kode: null },
] as const;

async function seedPemilik() {
  const name = process.env.SEED_PEMILIK_NAME ?? "Pemilik";
  const email = process.env.SEED_PEMILIK_EMAIL;
  const password = process.env.SEED_PEMILIK_PASSWORD;

  if (!email || !password) {
    console.warn("⚠  SEED_PEMILIK_EMAIL / SEED_PEMILIK_PASSWORD kosong, akun Pemilik dilewati.");
    return;
  }

  // Cari lewat role, bukan email: email Pemilik bisa diganti dari aplikasi, dan seed ulang
  // tidak boleh membuat Pemilik kedua.
  const existing = await prisma.user.findFirst({ where: { role: "pemilik" }, select: { email: true } });
  if (existing) {
    console.log(`✓ Akun Pemilik sudah ada: ${existing.email}`);
    return;
  }

  // Lewat Better Auth agar password di-hash dengan format yang benar.
  await auth.api.createUser({ body: { name, email, password, role: "pemilik" } });
  console.log(`✓ Akun Pemilik dibuat: ${email}`);
}

async function seedKategori() {
  for (const k of KATEGORI_DEFAULT) {
    await prisma.kategoriKeuangan.upsert({
      where: { nama_jenis: { nama: k.nama, jenis: k.jenis } },
      update: { kode: k.kode },
      create: { nama: k.nama, jenis: k.jenis, kode: k.kode },
    });
  }
  console.log(`✓ ${KATEGORI_DEFAULT.length} kategori keuangan`);
}

async function main() {
  await seedPemilik();
  await seedKategori();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
