CREATE TABLE "village_gnome" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "village_gnome" ADD CONSTRAINT "village_gnome_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "village_gnome_member_idx" ON "village_gnome" USING btree ("member_id","created_at");--> statement-breakpoint
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-28', 'À L''Atelier du village, un établi et un four pour fabriquer des nains de jardin. Choisis le chapeau, la barbe, l''humeur, la pose et ce qu''il tient à la main, donne-lui un nom, et passe-le au four : il t''attend dans ta déco, dedans comme dehors. Tu peux en faire autant que tu veux, et les repeindre quand l''envie te prend.');
