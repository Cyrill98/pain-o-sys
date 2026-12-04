ALTER TABLE "settings" ALTER COLUMN "business_name" SET DEFAULT 'PaintMan';
--> statement-breakpoint
UPDATE "settings" SET "business_name" = 'PaintMan' WHERE "business_name" = 'Painting Services';
