CREATE TABLE "child" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"kind" text DEFAULT '' NOT NULL,
	"born_on" date,
	"dietary_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"dietary_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "child_parent" (
	"child_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "child_parent_child_id_member_id_pk" PRIMARY KEY("child_id","member_id")
);
--> statement-breakpoint
ALTER TABLE "meal_guest" ADD COLUMN "child_id" uuid;--> statement-breakpoint
ALTER TABLE "santa_participant" ADD COLUMN "child_id" uuid;--> statement-breakpoint
ALTER TABLE "child_parent" ADD CONSTRAINT "child_parent_child_id_child_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."child"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_parent" ADD CONSTRAINT "child_parent_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "child_parent_member_idx" ON "child_parent" USING btree ("member_id");--> statement-breakpoint
ALTER TABLE "meal_guest" ADD CONSTRAINT "meal_guest_child_id_child_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."child"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "santa_participant" ADD CONSTRAINT "santa_participant_child_id_child_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."child"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "meal_guest_event_child_idx" ON "meal_guest" USING btree ("event_id","child_id");--> statement-breakpoint
CREATE INDEX "meal_guest_child_idx" ON "meal_guest" USING btree ("child_id");--> statement-breakpoint
CREATE UNIQUE INDEX "santa_participant_event_child_idx" ON "santa_participant" USING btree ("event_id","child_id");