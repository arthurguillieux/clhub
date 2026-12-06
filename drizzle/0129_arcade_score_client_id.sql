ALTER TABLE "arcade_score" ADD COLUMN "client_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "arcade_score_client_id_idx" ON "arcade_score" USING btree ("client_id");