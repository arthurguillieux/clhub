-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the lighter pages (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-26', 'Des pages plus légères : Partager, Se retrouver, Jouer et Célébrer tiennent sur un écran, avec un « + » pour ajouter directement. Les recos et la Prêtothèque montrent tout de suite ce qu''il y a, les rayons sur une ligne qui glisse.');
