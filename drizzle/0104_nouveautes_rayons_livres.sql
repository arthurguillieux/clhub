-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the two new book shelves (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-05', 'Deux nouveaux rayons pour les livres, en plus des romans et des BD : « Livres pour enfants » et « Sciences humaines ». L''import Babelio les reconnaît à l''éditeur et au code-barres (L''école des loisirs, Bayard Jeunesse, Gallimard Jeunesse… ; PUF, La Découverte, Érès, Dunod…), et les livres déjà importés ont été rangés. Sur la fiche d''un livre, « Ranger en : » le change de rayon en un geste.');
