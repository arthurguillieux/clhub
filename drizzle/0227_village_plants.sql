CREATE TABLE "village_watering" (
	"home_id" uuid NOT NULL,
	"plant" text NOT NULL,
	"day" date NOT NULL,
	CONSTRAINT "village_watering_home_id_plant_pk" PRIMARY KEY("home_id","plant")
);
--> statement-breakpoint
ALTER TABLE "village_watering" ADD CONSTRAINT "village_watering_home_id_village_home_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."village_home"("id") ON DELETE cascade ON UPDATE no action;