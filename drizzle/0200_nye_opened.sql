ALTER TABLE "nye_guest" ADD COLUMN "opened_at" timestamp with time zone;--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-13', 'Nouvel an, côté organisation : tu vois qui a ouvert son invitation, et quel jour.');
