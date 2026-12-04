-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the new book shelves (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-05', 'Cinq rayons de livres en plus : Manga et Comics (sortis de la BD), Pratique (cuisine, jardin, bricolage, guides), Beaux livres et Poésie & théâtre. Ceux qu''on reconnaît à leur code-barres ont déjà changé de rayon. Pour le reste, réimporte ton fichier Babelio : le CLHUB range mieux, d''après l''éditeur, les livres déjà dans ta bibliothèque — sauf ceux que quelqu''un a rangés à la main. Sur la fiche d''un livre, « Rayon : » le change en un geste.');
