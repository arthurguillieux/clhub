-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the solitaire's cascade, its win and Ctrl+Z (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-25', 'Solitaire : quand une carte monte sur sa pile, celles qui se libèrent la suivent toutes seules, avec une jolie glissade. Et gagner se fête : pelotes et feuilles qui tombent sur la table. Ctrl+Z (Cmd+Z sur Mac) annule aussi le dernier coup, au solitaire comme au sudoku.');
