ALTER TABLE "nye_guest" ADD COLUMN "mail_id" text;--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-13', 'Nouvel an, côté organisation : après l''envoi des invitations, tu vois personne par personne ce qui est parti, arrivé ou refusé, et pourquoi. Les organisateurs reçoivent l''invitation aussi.');
