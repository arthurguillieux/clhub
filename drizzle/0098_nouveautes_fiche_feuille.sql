-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the fiche in a sheet over the shelves (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-04', 'Dans la Bibliothèque, une fiche ne remplace plus la page : elle monte du bas, par-dessus tes étagères, qu''on voit encore en haut. Tu changes ton statut, tu recommandes, tu commentes, puis tu la fermes : bouton « Fermer », un toucher sur les étagères, ou en la tirant vers le bas. Tu retrouves ta bibliothèque exactement où tu en étais.');
