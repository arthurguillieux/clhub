ALTER TABLE "member" ADD COLUMN "agenda_prefs" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "club_event" ADD COLUMN "start_time" text;--> statement-breakpoint
ALTER TABLE "club_event" ADD COLUMN "end_time" text;--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-09', 'Agenda : coche les agendas des autres pour les voir par-dessus le tien, chacun sa couleur, au mois ou à la semaine. La semaine montre les heures où chacun n''est pas libre, toujours sans dire pourquoi.'),
('2026-12-09', 'Agenda : un évènement du club peut avoir une heure de début et de fin.');
