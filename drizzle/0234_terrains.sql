ALTER TABLE "village_member" ADD COLUMN "raised_at" timestamp with time zone;--> statement-breakpoint
-- Whoever has already been to the village keeps their house standing; the others will make theirs appear.
UPDATE "village_member" SET "raised_at" = coalesce("discovered_at", CASE WHEN "look" IS NOT NULL THEN "updated_at" END);
