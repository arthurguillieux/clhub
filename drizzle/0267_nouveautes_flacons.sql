-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the bottles of the salon: several pours at once, and a nudge (see 0029).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-28', 'Dans Les flacons, au salon, plus besoin d''attendre la fin d''un versement : enchaîne, ça suit. Il y a aussi un coup de pouce, autant de fois que tu veux : il montre quoi verser et où, et il te dit de combien de coups revenir en arrière quand le niveau ne peut plus se finir. Et les couleurs se distinguent mieux les unes des autres.');
