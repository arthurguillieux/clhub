-- The tower defense takes its new name in the records already told, so the news and the game agree.
UPDATE "activity" SET "payload" = jsonb_set("payload", '{game}', '"Un service à l''Espiègle"') WHERE "subject_ref" = 'arcade:buffet' AND "payload" ? 'game';--> statement-breakpoint
UPDATE "notification" SET "payload" = jsonb_set("payload", '{game}', '"Un service à l''Espiègle"') WHERE "entity_ref" = 'arcade:buffet' AND "payload" ? 'game';--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Borne d''arcade : La Défense du Buffet change de décor et devient « Un service à l''Espiègle ». Des clients grognons entrent, à toi de les dérider avant la sortie : un bon mot, un gravlax de saumon, un verre au bar. Chaque client qui repart en râlant coûte des étoiles. Les règles et les records ne changent pas.');
