-- Casse-briques rebalanced (quicker levels, capsules): the old scores belong to another game.
-- They are kept in arcade_score_archive, then the game's boards start from zero (its « record du club » lines too).
CREATE TABLE IF NOT EXISTS "arcade_score_archive" (LIKE "arcade_score" INCLUDING DEFAULTS);--> statement-breakpoint
ALTER TABLE "arcade_score_archive" ADD COLUMN IF NOT EXISTS "archived_at" timestamp with time zone NOT NULL DEFAULT now();--> statement-breakpoint
ALTER TABLE "arcade_score_archive" ADD COLUMN IF NOT EXISTS "reason" text;--> statement-breakpoint
INSERT INTO "arcade_score_archive" ("id", "game", "member_id", "score", "created_at", "client_id", "level", "duration_s", "reason")
  SELECT "id", "game", "member_id", "score", "created_at", "client_id", "level", "duration_s", 'casse-briques rééquilibré (06/12/2026)'
  FROM "arcade_score" WHERE "game" = 'casse-briques';--> statement-breakpoint
DELETE FROM "arcade_score" WHERE "game" = 'casse-briques';--> statement-breakpoint
DELETE FROM "activity" WHERE "kind" = 'arcade.record' AND "subject_ref" = 'arcade:casse-briques';--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Casse-briques remis à neuf : les parties sont plus rapides (la balle accélère et la raquette rétrécit d''un niveau à l''autre) et des capsules tombent des briques cassées : trois billes, raquette large, bille lente, boule de feu, vie en plus. Comme ce n''est plus tout à fait le même jeu, ses classements repartent de zéro (les anciens scores sont gardés de côté). À toi de réussir le premier record ! La barre d''espace met aussi en pause tous les jeux.');
