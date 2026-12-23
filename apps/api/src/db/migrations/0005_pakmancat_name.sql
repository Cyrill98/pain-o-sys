ALTER TABLE "settings" ALTER COLUMN "business_name" SET DEFAULT 'PakManCat';
--> statement-breakpoint
-- Rename only if the owner has not chosen their own name.
UPDATE "settings" SET "business_name" = 'PakManCat' WHERE "business_name" = 'PaintMan';
