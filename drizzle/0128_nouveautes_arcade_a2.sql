-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the arcade's second pass (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Arcade : un nouveau jeu, Le Déménagement (des cartons tombent dans un camion, chaque rangée pleine est chargée), et ton record à battre partout : « HI » en haut de l''écran pendant la partie, un encadré « Mes scores » (record, semaine, ta place au club, tes dernières parties) et les records de chacun sur sa fiche de membre. Sur téléphone, l''écran se fige pendant une partie (plus de page qui bouge sous le doigt), la barre du bas disparaît, et la croix du serpent se pose en transparence sur l''écran.');
