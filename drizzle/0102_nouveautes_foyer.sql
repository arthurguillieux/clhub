-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for households (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-05', 'Tu vis avec quelqu''un du club ? Paramètres › Mon foyer : propose-lui, et dès qu''il ou elle dit oui, vos deux bibliothèques n''en font plus qu''une, « Notre bibliothèque ». Ce que vous avez à la maison est commun (l''étagère « Chez nous »), avec un seul exemplaire dans la Prêtothèque ; ce que chacun lit, veut lire, a fini, note et recommande reste à lui : un bouton passe des lectures de l''un à celles de l''autre.');
