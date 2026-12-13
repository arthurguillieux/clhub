ALTER TABLE "nye_dish" ADD COLUMN "kind" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "amount" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_dish" ADD COLUMN "duration" text DEFAULT '' NOT NULL;--> statement-breakpoint
-- What was already written down: drinks become drinks, the rest stays a dish; an idea nobody filled in says nothing yet.
UPDATE "nye_dish" SET
  "kind" = CASE WHEN "category" = 'Boisson' THEN 'drink' WHEN "idea" AND "category" = '' AND "parts" IS NULL AND "steps" = '' THEN '' ELSE 'dish' END,
  "amount" = CASE WHEN "category" = 'Boisson' AND "parts" IS NOT NULL THEN "parts" || ' parts' ELSE '' END,
  "parts" = CASE WHEN "category" = 'Boisson' THEN NULL ELSE "parts" END,
  "category" = CASE WHEN "category" = 'Boisson' THEN '' ELSE "category" END;
--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-13', 'Nouvel an : « J''apporte quelque chose » ouvre une fiche qui s''adapte à ce que tu apportes : un plat, du tout prêt, à boire, un jeu ou autre chose.');
