-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for « Qui est là ? » (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-25', 'Qui est là ? Le point vert en haut et la carte de l''accueil te disent combien de membres sont là en même temps que toi, et dans quelle section, avec un bouton pour y aller aussi. Seule la section se voit, jamais la page, et rien n''est gardé. Pour ne pas être vu, décoche « Me montrer aux autres » dans la même fenêtre.');
