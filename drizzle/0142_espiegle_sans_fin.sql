-- Un service à l'Espiègle no longer stops at the twelfth table: the scores of the capped game can't be compared.
-- They are kept in arcade_score_archive (created by 0131), then the game's boards start from zero.
INSERT INTO "arcade_score_archive" ("id", "game", "member_id", "score", "created_at", "client_id", "level", "duration_s", "reason")
  SELECT "id", "game", "member_id", "score", "created_at", "client_id", "level", "duration_s", 'Un service à l''Espiègle sans fin (06/12/2026)'
  FROM "arcade_score" WHERE "game" = 'buffet';--> statement-breakpoint
DELETE FROM "arcade_score" WHERE "game" = 'buffet';--> statement-breakpoint
DELETE FROM "activity" WHERE "kind" = 'arcade.record' AND "subject_ref" = 'arcade:buffet';--> statement-breakpoint
-- The "Nouveautés" entry of 0141, the same evening, said the rules and records stayed: one entry tells it all.
UPDATE "changelog_entry" SET "summary" = 'Borne d''arcade : La Défense du Buffet change de décor et devient « Un service à l''Espiègle ». Des clients grognons entrent, à toi de les dérider avant la sortie : un bon mot, un gravlax de saumon, un verre au bar. Chaque client qui repart en râlant coûte des étoiles. Et le service ne s''arrête plus à la douzième tablée : elles sont de plus en plus coriaces, jusqu''à ta dernière étoile, et le score montre jusqu''où tu as tenu. Le classement de ce jeu repart donc de zéro (les anciens scores sont gardés de côté).'
  WHERE "summary" LIKE 'Borne d''arcade : La Défense du Buffet change de décor%';
