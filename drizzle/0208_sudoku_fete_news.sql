-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the sudoku's win celebration (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-25', 'Sudoku : terminer une grille se fête, avec la même pluie de pelotes et de feuilles que le solitaire, et un bouton pour passer à la grille suivante.');
