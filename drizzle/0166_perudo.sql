CREATE TABLE "perudo" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" uuid NOT NULL,
	"status" text DEFAULT 'lobby' NOT NULL,
	"state" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"winner_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "perudo_player" (
	"perudo_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"seat" integer,
	"answer" text DEFAULT 'invited' NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	CONSTRAINT "perudo_player_perudo_id_member_id_pk" PRIMARY KEY("perudo_id","member_id")
);
--> statement-breakpoint
ALTER TABLE "perudo" ADD CONSTRAINT "perudo_host_id_member_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perudo" ADD CONSTRAINT "perudo_winner_id_member_id_fk" FOREIGN KEY ("winner_id") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perudo_player" ADD CONSTRAINT "perudo_player_perudo_id_perudo_id_fk" FOREIGN KEY ("perudo_id") REFERENCES "public"."perudo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perudo_player" ADD CONSTRAINT "perudo_player_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "perudo_host_idx" ON "perudo" USING btree ("host_id");--> statement-breakpoint
CREATE INDEX "perudo_player_member_idx" ON "perudo_player" USING btree ("member_id");