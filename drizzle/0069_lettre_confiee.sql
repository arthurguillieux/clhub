ALTER TABLE "letter" ADD COLUMN "org_token" text;--> statement-breakpoint
ALTER TABLE "letter" ADD COLUMN "org_name" text;--> statement-breakpoint
ALTER TABLE "letter" ADD COLUMN "org_opened_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "letter" ADD CONSTRAINT "letter_org_token_unique" UNIQUE("org_token");