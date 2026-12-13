ALTER TABLE "nye_dish" ADD COLUMN "guest_id" uuid;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "idea" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "category" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "parts" integer;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "needs" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "suits" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "steps" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_guest" ADD COLUMN "courses_hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_item" ADD COLUMN "scope" text DEFAULT 'common' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_item" ADD COLUMN "category" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD CONSTRAINT "nye_dish_guest_id_nye_guest_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."nye_guest"("id") ON DELETE cascade ON UPDATE no action;