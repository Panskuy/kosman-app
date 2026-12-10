-- Jenis kelamin pasangan sekamar (dibaca dari KTP pasangan saat scan, atau dipilih admin).
-- Nullable: penghuni tanpa pasangan, dan pasangan yang didaftarkan sebelum kolom ini ada.
ALTER TABLE "penghuni" ADD COLUMN "pasanganJenisKelamin" "JenisKelamin";
