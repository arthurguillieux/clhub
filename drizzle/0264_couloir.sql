CREATE TABLE "march_idea" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"year" integer NOT NULL,
	"by_member" uuid NOT NULL,
	"name" text NOT NULL,
	"moment" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "march_picture" (
	"year" integer NOT NULL,
	"place" integer NOT NULL,
	"name" text NOT NULL,
	"moment" text NOT NULL,
	"text" text NOT NULL,
	"picture_id" uuid,
	"picture" "bytea",
	CONSTRAINT "march_picture_year_place_pk" PRIMARY KEY("year","place")
);
--> statement-breakpoint
CREATE TABLE "woman_portrait" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"hung_by" uuid NOT NULL,
	"name" text NOT NULL,
	"words" text NOT NULL,
	"picture" "bytea" NOT NULL,
	"thumb" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "woman_portrait_hung_by_unique" UNIQUE("hung_by")
);
--> statement-breakpoint
ALTER TABLE "march_idea" ADD CONSTRAINT "march_idea_by_member_member_id_fk" FOREIGN KEY ("by_member") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "woman_portrait" ADD CONSTRAINT "woman_portrait_hung_by_member_id_fk" FOREIGN KEY ("hung_by") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "march_idea_year_idx" ON "march_idea" USING btree ("year","created_at");