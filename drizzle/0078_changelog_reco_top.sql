-- Custom SQL migration file, put your code below! -- -- "Nouveautés" entry for the recos' top 3 and Spotify links (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-02', 'Les recos : chacun peut maintenant mettre ses 3 préférés de chaque rayon dans son top 3 (sur une reco que tu recommandes, « Mettre dans mon top 3 »). Les tops s''affichent sur la page de chaque membre, et en premier quand on regarde les recos d''un ami. Et la musique et les podcasts trouvés en ligne s''ouvrent maintenant dans Spotify.');
