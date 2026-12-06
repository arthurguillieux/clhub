ALTER TABLE "booking" ADD COLUMN "proposed_start_date" date;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "proposed_end_date" date;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "proposed_at" timestamp with time zone;