-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for New Year's Eve in the Agora (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-26', 'Au village, touche « en ligne » en haut à droite pour voir qui est où, aller voir quelqu''un ou lui faire coucou. Et le 31 décembre à 23 h 30, rendez-vous dans l''Agora : compte à rebours, feux d''artifice et confettis !');
