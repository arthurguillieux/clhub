CREATE TABLE "village_home" (
	"id" uuid PRIMARY KEY NOT NULL,
	"household_id" uuid,
	"member_id" uuid,
	"plot" integer,
	"house" jsonb,
	"rev" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "village_home_plot_unique" UNIQUE("plot")
);
--> statement-breakpoint
ALTER TABLE "village_home" ADD CONSTRAINT "village_home_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_home" ADD CONSTRAINT "village_home_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;