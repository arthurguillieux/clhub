CREATE TABLE "village_bottle" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"by_member" uuid NOT NULL,
	"text" text NOT NULL,
	"signed" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "village_bottle_found" (
	"bottle_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"reply" text,
	"found_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "village_bottle_found_bottle_id_member_id_pk" PRIMARY KEY("bottle_id","member_id")
);
--> statement-breakpoint
ALTER TABLE "village_bottle" ADD CONSTRAINT "village_bottle_by_member_member_id_fk" FOREIGN KEY ("by_member") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_bottle_found" ADD CONSTRAINT "village_bottle_found_bottle_id_village_bottle_id_fk" FOREIGN KEY ("bottle_id") REFERENCES "public"."village_bottle"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_bottle_found" ADD CONSTRAINT "village_bottle_found_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;