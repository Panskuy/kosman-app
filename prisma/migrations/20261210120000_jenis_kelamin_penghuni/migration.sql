-- Jenis kelamin penghuni (dibaca dari KTP saat scan, atau dipilih admin).
-- Nullable: penghuni lama belum punya datanya; form mewajibkan saat disimpan.
CREATE TYPE "JenisKelamin" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');

ALTER TABLE "penghuni" ADD COLUMN "jenisKelamin" "JenisKelamin";
