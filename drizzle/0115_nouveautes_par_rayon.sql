-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the bookcase by rayon (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-05', 'Ta bibliothèque peut se ranger comme une librairie : sous « Étagères », choisis « Par rayon ». Une étagère pour les BD, une pour les mangas, les comics, les romans…, les tomes d''une série côte à côte et dans l''ordre ; ce que tu lis en ce moment reste posé de face au-dessus. « Par où j''en suis » remet les étagères En cours, Ma liste, Finis. Ton choix est gardé sur ton téléphone.');
