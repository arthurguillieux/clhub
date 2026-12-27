-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the inner walls built by hand and the decoration that no longer gets lost (see 0029).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-27', 'Chez toi, au village, tu montes et tu enlèves les murs intérieurs comme tu veux : Personnaliser, Dedans, « Murs ».'),
('2026-12-27', 'Ta déco ne se perd plus si le CLHUB se met à jour pendant que tu décores, et à deux dans la même maison, vos changements s''additionnent.'),
('2026-12-27', 'Quand tu es chez toi ou que tu décores, les autres te voient à la maison, plus en train de te balader dans les rues.');
