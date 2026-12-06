CREATE TABLE "arcade_score" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game" text NOT NULL,
	"member_id" uuid NOT NULL,
	"score" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "arcade_score" ADD CONSTRAINT "arcade_score_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "arcade_score_game_idx" ON "arcade_score" USING btree ("game","created_at");--> statement-breakpoint
CREATE INDEX "arcade_score_member_idx" ON "arcade_score" USING btree ("member_id");