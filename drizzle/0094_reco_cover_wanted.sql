ALTER TABLE "reco" ADD COLUMN "cover_wanted_by_id" uuid;--> statement-breakpoint
ALTER TABLE "reco" ADD CONSTRAINT "reco_cover_wanted_by_id_member_id_fk" FOREIGN KEY ("cover_wanted_by_id") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- The imports of 03/12 still fetching their covers when this version came: picked up again.
UPDATE "reco" SET "cover_wanted_by_id" = "created_by_id"
WHERE "shelf" IN ('roman', 'bd') AND "isbn" IS NOT NULL AND "image_path" IS NULL AND "created_by_id" IS NOT NULL AND "created_at" >= '2026-12-03';
