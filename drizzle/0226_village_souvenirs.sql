CREATE TABLE "village_snowman" (
	"day" date NOT NULL,
	"step" integer NOT NULL,
	"member_id" uuid NOT NULL,
	CONSTRAINT "village_snowman_day_step_pk" PRIMARY KEY("day","step")
);
--> statement-breakpoint
CREATE TABLE "village_souvenir" (
	"member_id" uuid NOT NULL,
	"souvenir" text NOT NULL,
	"found_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "village_souvenir_member_id_souvenir_pk" PRIMARY KEY("member_id","souvenir")
);
--> statement-breakpoint
ALTER TABLE "member" ADD COLUMN "birthday" text;--> statement-breakpoint
ALTER TABLE "village_snowman" ADD CONSTRAINT "village_snowman_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "village_souvenir" ADD CONSTRAINT "village_souvenir_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;