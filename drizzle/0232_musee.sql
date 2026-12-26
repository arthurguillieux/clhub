CREATE TABLE "museum_word" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"work_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "museum_work" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"hung_by" uuid,
	"title" text NOT NULL,
	"made_by" text,
	"day" date NOT NULL,
	"place" text NOT NULL,
	"ratio" real NOT NULL,
	"picture" "bytea" NOT NULL,
	"thumb" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "museum_word" ADD CONSTRAINT "museum_word_work_id_museum_work_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."museum_work"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "museum_word" ADD CONSTRAINT "museum_word_author_id_member_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "museum_work" ADD CONSTRAINT "museum_work_hung_by_member_id_fk" FOREIGN KEY ("hung_by") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "museum_word_work_idx" ON "museum_word" USING btree ("work_id","created_at");--> statement-breakpoint
CREATE INDEX "museum_work_day_idx" ON "museum_work" USING btree ("day");