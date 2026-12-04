-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entries for pass 2 (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-05', 'Les livres circulent : en haut de ta Bibliothèque, « N livres de ta liste sont chez quelqu''un du club », avec « L''emprunter » ou « Demander à Léa ». Et quand quelqu''un a chez lui un livre de ta liste, tu reçois une notification. Sur la fiche d''un tome, « La série » montre tous les tomes du club : ceux que tu as, qui a les autres, et ceux que personne n''a.'),
('2026-12-05', 'Nouveau dans ta Bibliothèque : « En librairie ». Un livre en main ? Scanne son code-barres, le CLHUB te répond tout de suite : tu l''as déjà, Léa l''a (pas besoin de l''acheter !), ou personne ne l''a — et « Je le note » le met dans ta liste.');
