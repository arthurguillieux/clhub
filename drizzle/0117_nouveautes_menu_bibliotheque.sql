-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the tidier library menu (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'La Bibliothèque est plus lisible : en haut, une recherche et deux boutons, « Filtres » (rayons et genres) et « Affichage » (étagères ou couvertures, rangement, bois, tri). Les chiffres se replient derrière « Détails », et « + Ajouter » regroupe l''ajout, le scan en librairie et l''import Babelio.');
