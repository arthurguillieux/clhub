ALTER TABLE "reco" ADD COLUMN "genres" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "reco" ADD COLUMN "genres_by_hand" boolean DEFAULT false NOT NULL;