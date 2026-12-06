-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the arcade (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'La borne d''arcade du CLHUB ouvre, dans Jouer : serpent, démineur, casse-briques et Le Glouton (un gourmand qui mange les miettes du buffet pendant que des invités affamés lui courent après). Chaque jeu a son classement de tous les temps et celui de la semaine (remis à zéro chaque lundi) ; battre le record du club s''affiche sur l''accueil.');
