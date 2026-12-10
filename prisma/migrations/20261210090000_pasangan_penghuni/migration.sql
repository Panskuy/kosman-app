-- Pasangan suami/istri yang tinggal sekamar dengan penghuni (tanpa akun sendiri).
ALTER TABLE "penghuni" ADD COLUMN     "pasanganFotoIdentitasPath" TEXT,
ADD COLUMN     "pasanganNama" TEXT,
ADD COLUMN     "pasanganNoHp" TEXT;

-- Data pasangan wajib lengkap: nama dan KTP diisi bersamaan, nomor HP hanya boleh ada jika ada pasangan.
ALTER TABLE "penghuni" ADD CONSTRAINT "penghuni_pasangan_lengkap" CHECK (
  ("pasanganNama" IS NULL AND "pasanganFotoIdentitasPath" IS NULL AND "pasanganNoHp" IS NULL)
  OR ("pasanganNama" IS NOT NULL AND "pasanganFotoIdentitasPath" IS NOT NULL)
);
