CREATE TABLE "nye_dish" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meal_id" uuid NOT NULL,
	"name" text NOT NULL,
	"pricing" text DEFAULT 'ingredient' NOT NULL,
	"price_cents" integer,
	"price_per_person" boolean DEFAULT false NOT NULL,
	"recipe_id" uuid,
	"sort" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN "new_year" text;--> statement-breakpoint
ALTER TABLE "nye_cost" ADD COLUMN "more_to_buy" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_edition" ADD COLUMN "place_by_nights" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_expense" ADD COLUMN "planned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_guest" ADD COLUMN "invited_by" text;--> statement-breakpoint
ALTER TABLE "nye_item" ADD COLUMN "price_for" text DEFAULT 'pack' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_item" ADD COLUMN "dish_id" uuid;--> statement-breakpoint
ALTER TABLE "nye_list" ADD COLUMN "kind" text DEFAULT 'list' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_list" ADD COLUMN "more_to_buy" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_task" ADD COLUMN "menus" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD CONSTRAINT "nye_dish_meal_id_nye_meal_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."nye_meal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD CONSTRAINT "nye_dish_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nye_dish_meal_idx" ON "nye_dish" USING btree ("meal_id");--> statement-breakpoint
ALTER TABLE "nye_item" ADD CONSTRAINT "nye_item_dish_id_nye_dish_id_fk" FOREIGN KEY ("dish_id") REFERENCES "public"."nye_dish"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nye_item_dish_idx" ON "nye_item" USING btree ("dish_id");--> statement-breakpoint
-- The mission of the menus, in the editions already there, opens the menus to whoever took it on.
UPDATE "nye_task" SET "menus" = true WHERE "title" ILIKE '%menu%';--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-08', 'Nouvel an, côté organisateurs : on colle toute une liste d''invités copiée d''Excel, ou on coche les membres d''un coup. Chaque ligne dit ce qu''est devenue l''invitation (mail parti, notification seulement, lien à envoyer). Et le lieu peut se payer selon les nuits passées.'),
('2026-12-08', 'Nouvel an, les menus : des plats par repas, avec leurs ingrédients, au prix de chaque ingrédient ou à un prix par plat. Les quantités suivent le nombre de personnes à table et remplissent les courses et le budget. Qui prend la mission des menus a sa page pour les préparer, et après la fête les plats rejoignent les recettes du club.'),
('2026-12-08', 'Nouvel an : « Je vais l''avancer ». Tu annonces les courses que tu vas payer pour tout le monde, et ça se retire tout de suite de ce que tu dois verser. Une fois l''achat fait, tu notes le montant exact.');
