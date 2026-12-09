-- Slug URL kamar (/kamar/[slug]), diturunkan dari nomor. Aturan sama dengan src/features/kamar/slug.ts.
-- Kolom ditambah nullable dulu agar kamar yang sudah ada bisa diisi sebelum dijadikan wajib.
ALTER TABLE "kamar" ADD COLUMN "slug" TEXT;

UPDATE "kamar"
SET "slug" = trim(both '-' from regexp_replace(lower("nomor"), '[^a-z0-9]+', '-', 'g'));

-- Slug kosong, atau sama dengan kamar lain (mis. "A 3" dan "A-3"), diberi akhiran id agar tetap unik.
UPDATE "kamar" k
SET "slug" = CASE WHEN k."slug" = '' THEN k."id" ELSE k."slug" || '-' || k."id" END
WHERE k."slug" = ''
   OR EXISTS (SELECT 1 FROM "kamar" o WHERE o."slug" = k."slug" AND o."id" < k."id");

ALTER TABLE "kamar" ALTER COLUMN "slug" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "kamar_slug_key" ON "kamar"("slug");
