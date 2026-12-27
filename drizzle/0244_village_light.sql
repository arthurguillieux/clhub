CREATE TABLE "village_light" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"by_member" uuid NOT NULL,
	"to_member" uuid,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "village_light" ADD CONSTRAINT "village_light_by_member_member_id_fk" FOREIGN KEY ("by_member") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_light" ADD CONSTRAINT "village_light_to_member_member_id_fk" FOREIGN KEY ("to_member") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "village_light_created_idx" ON "village_light" USING btree ("created_at");