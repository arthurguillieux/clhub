-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the plots of the village (see 0029).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-27', 'Au village, chacun fait maintenant apparaître sa maison à sa première visite. En attendant, son terrain est réservé, avec une pancarte à son nom. Déjà passé par là ? Ta maison n''a pas bougé.'),
('2026-12-27', 'Au village, tu peux peindre les murs de chaque pièce, ou de toute la maison d''un coup : c''est dans Personnaliser, au rayon « Peinture ». Les cloisons prennent enfin la couleur de leur pièce, et les tapis se superposent sans scintiller.');
