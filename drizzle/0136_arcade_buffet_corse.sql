-- La Défense du Buffet made harder (coats, powers, rising prices): the old scores belong to another game.
-- They are kept in arcade_score_archive (created by 0131), then the game's boards start from zero.
INSERT INTO "arcade_score_archive" ("id", "game", "member_id", "score", "created_at", "client_id", "level", "duration_s", "reason")
  SELECT "id", "game", "member_id", "score", "created_at", "client_id", "level", "duration_s", 'Défense du Buffet corsée (06/12/2026)'
  FROM "arcade_score" WHERE "game" = 'buffet';--> statement-breakpoint
DELETE FROM "arcade_score" WHERE "game" = 'buffet';--> statement-breakpoint
DELETE FROM "activity" WHERE "kind" = 'arcade.record' AND "subject_ref" = 'arcade:buffet';--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'La Défense du Buffet se corse : poser des tours et regarder ne suffit plus. Les invités s''équipent (l''eau glisse sur les parapluies, la crème sur les cirés, le froid ne fait rien aux doudounes), des serveurs soignent les autres, et chaque tour identique coûte plus cher que la précédente. En échange, tu vois toujours qui arrive à la vague suivante, et tu as deux pouvoirs : renverser le punch sur le tapis et sonner la cloche. Les classements de ce jeu repartent de zéro (les anciens scores sont gardés de côté).');
