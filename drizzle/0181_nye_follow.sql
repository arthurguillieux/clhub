ALTER TABLE "nye_guest" ADD COLUMN "confirmed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_guest" ADD COLUMN "bring_nothing" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_guest" ADD COLUMN "nudged_at" timestamp with time zone;--> statement-breakpoint
-- Whoever had already chosen their days or meals has said them.
UPDATE "nye_guest" SET "confirmed" = true WHERE "days" IS NOT NULL OR "meals" IS NOT NULL;
