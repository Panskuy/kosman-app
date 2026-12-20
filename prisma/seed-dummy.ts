/**
 * Data DUMMY untuk development lokal (semua karangan). Jalankan: npm run db:seed:dummy
 * Jalankan `npm run db:seed` dulu. Aman diulang (idempotent).
 * Foto/bukti memakai path palsu, jadi gambarnya tidak tampil.
 * JANGAN dijalankan ke database produksi.
 */
import { auth } from "@/server/auth/auth";
import { prisma } from "@/server/db/prisma";
import { slugKamar } from "@/features/kamar/slug";

const PASSWORD = "Dummy12345!";

// Pengaman: data dummy hanya boleh masuk ke database di komputer sendiri.
function pastikanDatabaseLokal() {
  const url = process.env.DATABASE_URL ?? "";
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // URL tidak terbaca: perlakukan sebagai tidak aman
  }
  const lokal = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host);
  if (process.env.NODE_ENV === "production" || !lokal) {
    console.error(`✗ Ditolak: seed dummy hanya untuk database lokal (host sekarang: "${host || "tidak terbaca"}").`);
    process.exit(1);
  }
}
pastikanDatabaseLokal();

async function user(name: string, email: string, role: "pemilik" | "penjaga" | "penghuni") {
  const ada = await prisma.user.findUnique({ where: { email } });
  if (ada) return ada;
  await auth.api.createUser({ body: { name, email, password: PASSWORD, role } });
  return prisma.user.findUniqueOrThrow({ where: { email } });
}

const tgl = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

async function main() {
  const pemilik = await prisma.user.findFirstOrThrow({ where: { role: "pemilik" } });
  const penjaga = await user("Penjaga Dummy", "penjaga@dummy.local", "penjaga");

  const kamarData = [
    { nomor: "A1", tipe: "AC", harga: 1200000, fasilitas: ["Kasur", "Lemari", "AC", "Kamar mandi dalam"] },
    { nomor: "A2", tipe: "AC", harga: 1200000, fasilitas: ["Kasur", "Lemari", "AC", "Kamar mandi dalam"] },
    { nomor: "A3", tipe: "AC", harga: 1300000, fasilitas: ["Kasur", "Lemari", "AC", "Meja belajar"] },
    { nomor: "B1", tipe: "NON_AC", harga: 800000, fasilitas: ["Kasur", "Lemari", "Kipas angin"] },
    { nomor: "B2", tipe: "NON_AC", harga: 800000, fasilitas: ["Kasur", "Lemari", "Kipas angin"] },
    { nomor: "B3", tipe: "NON_AC", harga: 850000, fasilitas: ["Kasur", "Lemari", "Kipas angin", "Meja belajar"] },
  ] as const;

  const kamar: Record<string, { id: string }> = {};
  for (const k of kamarData) {
    kamar[k.nomor] = await prisma.kamar.upsert({
      where: { nomor: k.nomor },
      update: {},
      create: {
        nomor: k.nomor,
        slug: slugKamar(k.nomor),
        tipe: k.tipe,
        harga: k.harga,
        panjangCm: 400,
        lebarCm: 300,
        fasilitas: [...k.fasilitas],
        deskripsi: `Kamar ${k.nomor} (data dummy).`,
        status: "KOSONG",
      },
    });
  }

  const penghuniData = [
    { nama: "Budi Santoso", email: "budi@dummy.local", kamar: "A1", jk: "LAKI_LAKI", hp: "081200000001", jt: 5 },
    { nama: "Siti Aminah", email: "siti@dummy.local", kamar: "A2", jk: "PEREMPUAN", hp: "081200000002", jt: 10 },
    { nama: "Andi Wijaya", email: "andi@dummy.local", kamar: "B1", jk: "LAKI_LAKI", hp: "081200000003", jt: 15 },
  ] as const;

  const now = new Date();
  const thn = now.getUTCFullYear();
  const bln = now.getUTCMonth() + 1;
  const kategoriSewa = await prisma.kategoriKeuangan.findUniqueOrThrow({ where: { kode: "SEWA" } });

  const penghuniIds: Record<string, string> = {};
  for (const p of penghuniData) {
    const u = await user(p.nama, p.email, "penghuni");
    penghuniIds[p.email] = u.id;
    const ada = await prisma.penghuni.findUnique({ where: { userId: u.id } });
    if (ada) continue;
    const ph = await prisma.penghuni.create({
      data: {
        userId: u.id,
        kamarId: kamar[p.kamar].id,
        noHp: p.hp,
        jenisIdentitas: "KTP",
        jenisKelamin: p.jk,
        fotoIdentitasPath: "dummy/ktp.jpg",
        kontakDaruratNama: "Keluarga Dummy",
        kontakDaruratHp: "081200009999",
        kontakDaruratHubungan: "Orang tua",
        tanggalMasuk: tgl(thn, Math.max(1, bln - 3), 1),
        hariJatuhTempo: p.jt,
      },
    });
    await prisma.kamar.update({ where: { id: kamar[p.kamar].id }, data: { status: "TERISI" } });

    const harga = kamarData.find((k) => k.nomor === p.kamar)!.harga;
    // 3 bulan lalu sampai bulan ini
    for (let i = 3; i >= 0; i--) {
      const d = new Date(Date.UTC(thn, bln - 1 - i, 1));
      const t = d.getUTCFullYear();
      const b = d.getUTCMonth() + 1;
      const lunas = i > 0 || p.nama === "Budi Santoso";
      const tagihan = await prisma.tagihan.create({
        data: {
          penghuniId: ph.id,
          tahun: t,
          bulan: b,
          nominal: harga,
          jatuhTempo: tgl(t, b, p.jt),
          status: lunas ? "LUNAS" : p.nama === "Siti Aminah" ? "MENUNGGU_VERIFIKASI" : "BELUM_BAYAR",
        },
      });
      if (lunas || p.nama === "Siti Aminah") {
        const pay = await prisma.pembayaran.create({
          data: {
            tagihanId: tagihan.id,
            nominal: harga,
            buktiPath: "dummy/bukti.jpg",
            status: lunas ? "DITERIMA" : "MENUNGGU",
            diverifikasiOlehId: lunas ? pemilik.id : null,
            diverifikasiPada: lunas ? new Date() : null,
          },
        });
        if (lunas) {
          await prisma.transaksiKeuangan.create({
            data: {
              jenis: "PEMASUKAN",
              nominal: harga,
              tanggal: tgl(t, b, p.jt),
              keterangan: `Sewa ${p.kamar} ${b}/${t}`,
              kategoriId: kategoriSewa.id,
              dicatatOlehId: pemilik.id,
              pembayaranId: pay.id,
            },
          });
        }
      }
    }
  }

  // Kamar terbooking + booking menunggu
  if (!(await prisma.booking.findFirst({ where: { nama: "Calon Dummy" } }))) {
    await prisma.booking.create({
      data: {
        nama: "Calon Dummy",
        noHp: "081200000010",
        rencanaTanggalMasuk: tgl(thn, bln, 28),
        nominalDp: 300000,
        buktiDpPath: "dummy/dp.jpg",
        kamarId: kamar["A3"].id,
      },
    });
    await prisma.kamar.update({ where: { id: kamar["A3"].id }, data: { status: "TERBOOKING" } });
  }

  // Komplain
  if ((await prisma.komplain.count()) === 0) {
    const k1 = await prisma.komplain.create({
      data: {
        jenis: "KAMAR",
        judul: "AC kurang dingin",
        deskripsi: "AC di kamar A1 tidak dingin sejak minggu lalu.",
        kamarId: kamar["A1"].id,
        pelaporId: penghuniIds["budi@dummy.local"],
      },
    });
    await prisma.riwayatKomplain.create({ data: { komplainId: k1.id, status: "DITERIMA", olehId: penghuniIds["budi@dummy.local"] } });
    const k2 = await prisma.komplain.create({
      data: {
        jenis: "UMUM",
        judul: "Lampu koridor mati",
        deskripsi: "Lampu koridor lantai 1 mati.",
        status: "SELESAI",
        selesaiPada: new Date(),
        pelaporId: penghuniIds["siti@dummy.local"],
      },
    });
    await prisma.riwayatKomplain.createMany({
      data: [
        { komplainId: k2.id, status: "DITERIMA", olehId: penghuniIds["siti@dummy.local"] },
        { komplainId: k2.id, status: "SELESAI", catatan: "Lampu sudah diganti.", olehId: penjaga.id },
      ],
    });
  }

  // Pengumuman
  if ((await prisma.pengumuman.count()) === 0) {
    await prisma.pengumuman.createMany({
      data: [
        { judul: "Pembayaran listrik", isi: "Mohon hemat listrik. Token dibagi rata tiap bulan.", penulisId: pemilik.id },
        { judul: "Kerja bakti", isi: "Kerja bakti hari Minggu pukul 08.00.", penulisId: penjaga.id },
      ],
    });
  }

  // Pengeluaran
  if ((await prisma.transaksiKeuangan.count({ where: { jenis: "PENGELUARAN" } })) === 0) {
    const kat = await prisma.kategoriKeuangan.findFirstOrThrow({ where: { nama: "Servis AC" } });
    await prisma.transaksiKeuangan.create({
      data: { jenis: "PENGELUARAN", nominal: 250000, tanggal: tgl(thn, bln, 2), keterangan: "Servis AC A1", kategoriId: kat.id, dicatatOlehId: pemilik.id },
    });
  }

  console.log("✓ Data dummy siap.");
  console.log(`  Penjaga : penjaga@dummy.local / ${PASSWORD}`);
  console.log(`  Penghuni: budi@dummy.local, siti@dummy.local, andi@dummy.local / ${PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
