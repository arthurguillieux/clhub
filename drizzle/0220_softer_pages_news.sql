-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the second and third lightening passes (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-26', 'Encore plus doux : sur un potluck, un objet ou une fiche membre, ce qui peut attendre se déplie d''un geste ; les longues explications sont derrière « Comment ça marche ? » ; et le bouton principal est le même partout.');
