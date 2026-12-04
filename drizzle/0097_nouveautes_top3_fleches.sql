-- Custom SQL migration file, put your code below! --
-- The top 3 shelf now shows one rayon at a time, with arrows: its "Nouveautés" entry (0096) says so.
UPDATE "changelog_entry"
SET "summary" = 'Tout en haut de chaque bibliothèque, ton top 3 est maintenant exposé de face, avec une petite étoile dorée sur chaque couverture. Un rayon à la fois (celui où tu as le plus de livres d''abord) : les flèches dorées passent à tes tops BD, romans, séries… Chez les autres, c''est leur top 3 qui t''accueille.'
WHERE "entry_date" = '2026-12-04' AND "summary" LIKE 'Tout en haut de chaque bibliothèque, ton top 3%';
