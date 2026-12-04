-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for genres (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-05', 'Les livres, films et séries ont maintenant des genres : polar, science-fiction, fantasy, fantastique, romance, historique, aventure, humour, feel-good, biographie — plusieurs à la fois. Sur la fiche, « + Ajouter des genres » si tu l''as dans ta bibliothèque. Dans ta Bibliothèque, touche un genre pour ne garder que lui, et « Qui l''a ? » les trouve aussi (tape « fantasy »). Les livres déjà dans le club seront triés d''un coup très bientôt.');
