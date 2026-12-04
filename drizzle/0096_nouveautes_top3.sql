-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the top 3 on the shelves (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-04', 'Tout en haut de chaque bibliothèque, ton top 3 est maintenant exposé de face, avec une petite étoile dorée sur chaque couverture : les trois œuvres que tu as mises dans ton top 3 de chaque rayon des recos. Chez les autres, c''est leur top 3 qui t''accueille.');
