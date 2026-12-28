CREATE TABLE "village_crop" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bed" integer NOT NULL,
	"kind" text NOT NULL,
	"sown_by" uuid,
	"sown_on" date NOT NULL,
	"picked_by" uuid,
	"picked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "village_goat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sponsor_id" uuid,
	"name" text NOT NULL,
	"look" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "village_goat_sponsor_id_unique" UNIQUE("sponsor_id")
);
--> statement-breakpoint
CREATE TABLE "village_waterday" (
	"crop_id" uuid NOT NULL,
	"day" date NOT NULL,
	"member_id" uuid,
	CONSTRAINT "village_waterday_crop_id_day_pk" PRIMARY KEY("crop_id","day")
);
--> statement-breakpoint
ALTER TABLE "village_crop" ADD CONSTRAINT "village_crop_sown_by_member_id_fk" FOREIGN KEY ("sown_by") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_crop" ADD CONSTRAINT "village_crop_picked_by_member_id_fk" FOREIGN KEY ("picked_by") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_goat" ADD CONSTRAINT "village_goat_sponsor_id_member_id_fk" FOREIGN KEY ("sponsor_id") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_waterday" ADD CONSTRAINT "village_waterday_crop_id_village_crop_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."village_crop"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_waterday" ADD CONSTRAINT "village_waterday_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "village_crop_bed_idx" ON "village_crop" USING btree ("bed") WHERE "village_crop"."picked_at" is null;--> statement-breakpoint
CREATE INDEX "village_crop_picked_idx" ON "village_crop" USING btree ("picked_at");