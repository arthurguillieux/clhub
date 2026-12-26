-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the lighter home page (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-26', 'L''accueil s''allège : ce qui t''attend en haut, la vie du club en dessous, et tes notifications sous la cloche, dans la barre du haut. Au solitaire, le CLHUB te dit quand une donne est vraiment bloquée. Et les bibliothèques des autres se retrouvent d''un coup d''œil, sous le titre de la tienne.');
