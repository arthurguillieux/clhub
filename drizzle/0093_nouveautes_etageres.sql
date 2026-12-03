-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the bookcase view (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-03', 'La Bibliothèque est devenue une vraie bibliothèque : tes livres rangés sur des étagères, dos à l''extérieur, chacun de la couleur de sa couverture. Ce que tu lis en ce moment est posé de face, les jeux de société sont empilés à plat, une pastille orange marque ce que tu prêtes. Touche un dos : le livre sort et sa fiche s''ouvre. Le bois se choisit en bas (chêne, noyer, laqué noir), et « Couvertures » remet la grille d''avant.');
