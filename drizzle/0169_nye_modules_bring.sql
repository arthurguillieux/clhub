CREATE TABLE "nye_bring" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"edition_id" uuid NOT NULL,
	"meal_id" uuid NOT NULL,
	"guest_id" uuid,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "nye_edition" ADD COLUMN "modules" jsonb DEFAULT '["presence","bring","missions","lists","budget"]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_guest" ADD COLUMN "meals" jsonb;--> statement-breakpoint
ALTER TABLE "nye_bring" ADD CONSTRAINT "nye_bring_edition_id_nye_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."nye_edition"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nye_bring" ADD CONSTRAINT "nye_bring_meal_id_nye_meal_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."nye_meal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nye_bring" ADD CONSTRAINT "nye_bring_guest_id_nye_guest_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."nye_guest"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nye_bring_edition_idx" ON "nye_bring" USING btree ("edition_id");--> statement-breakpoint
CREATE INDEX "nye_bring_meal_idx" ON "nye_bring" USING btree ("meal_id");