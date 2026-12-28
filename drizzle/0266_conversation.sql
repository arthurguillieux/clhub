CREATE TABLE "village_line" (
	"id" text PRIMARY KEY NOT NULL,
	"by_member" uuid NOT NULL,
	"name" text NOT NULL,
	"face" text,
	"text" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "village_line" ADD CONSTRAINT "village_line_by_member_member_id_fk" FOREIGN KEY ("by_member") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "village_line_at_idx" ON "village_line" USING btree ("at");