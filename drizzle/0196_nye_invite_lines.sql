ALTER TABLE "nye_edition" ADD COLUMN "invite_lines" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-13', 'Nouvel an : les mails prennent l''allure de la fête, et les organisateurs peuvent changer ou retirer chaque ligne de l''invitation.');
