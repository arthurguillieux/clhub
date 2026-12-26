-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the village without its three buttons (see 0029).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-27', 'Au village, les boutons « Village », « Chez moi » et « L''Agora » ont disparu : on se promène à pied, et on entre par les portes.');
