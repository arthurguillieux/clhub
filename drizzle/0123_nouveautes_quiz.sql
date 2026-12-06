-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the quizzes (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Quiz et buzzer : tu peux maintenant écrire tes propres quiz (choix multiple, vrai ou faux, estimation, réponse libre qui pardonne les fautes de frappe, remise dans l''ordre, avec une image ou un extrait audio) et y jouer chez toi. Chaque quiz a son classement et son podium : seule ta première partie compte, les suivantes sont pour s''entraîner. Le buzzer de soirée reste à côté, au même endroit.');
