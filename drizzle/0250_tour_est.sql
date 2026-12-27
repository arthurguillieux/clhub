CREATE TABLE "village_climb" (
	"member_id" uuid NOT NULL,
	"day" text NOT NULL,
	"score" integer NOT NULL,
	"floor" integer NOT NULL,
	"hero" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "village_climb_member_id_day_pk" PRIMARY KEY("member_id","day")
);
--> statement-breakpoint
CREATE TABLE "village_tower" (
	"member_id" uuid PRIMARY KEY NOT NULL,
	"run" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "village_climb" ADD CONSTRAINT "village_climb_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_tower" ADD CONSTRAINT "village_tower_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "village_climb_day_idx" ON "village_climb" USING btree ("day","score");