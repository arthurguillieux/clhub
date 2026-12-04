-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for filling the Prêtothèque (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-05', 'Remplir la Prêtothèque devient facile. « Le tour du garage » : une liste d''objets courants, pièce par pièce (l''atelier, le jardin, la maison, les fêtes, partir, les petits) — coche ce que tu as, un bouton, et tout y est, rangé et avec les consignes utiles ; les photos plus tard. Sur l''objet d''un copain, « J''ai le même » crée le tien en un geste. Et pour un objet à la fois, il suffit maintenant de son nom (et d''une photo si tu veux) : le rayon se devine tout seul, le reste est rangé dans « Plus de détails ».');
