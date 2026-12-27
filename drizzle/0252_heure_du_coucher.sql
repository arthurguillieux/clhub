ALTER TABLE "village_child" ALTER COLUMN "look" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "village_child" ADD COLUMN "bedtime" jsonb;