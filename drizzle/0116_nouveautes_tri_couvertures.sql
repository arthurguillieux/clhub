-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for sorting the covers (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Dans ta Bibliothèque, en « Couvertures », choisis l''ordre : les derniers ajoutés d''abord, de A à Z (les tomes d''une série à la suite), ou par auteur. Ton choix est gardé sur ton téléphone.');
