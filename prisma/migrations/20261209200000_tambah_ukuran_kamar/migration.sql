-- Ukuran lantai kamar dalam sentimeter (boleh kosong untuk kamar lama)
ALTER TABLE "kamar" ADD COLUMN     "lebarCm" INTEGER,
ADD COLUMN     "panjangCm" INTEGER;
