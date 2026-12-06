-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entries for the live quizzes and the grand mélange (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Quiz en soirée : depuis la page d''un quiz, « Lancer en soirée » affiche les questions sur la télé et chacun répond sur son téléphone en scannant un QR code (pas besoin de compte). Les réponses sont corrigées toutes seules, avec un podium à la fin ; les résultats de la soirée restent sur la page du quiz, à part du classement individuel.'),
('2026-12-06', 'Le grand mélange : dans Quiz et buzzer, tire au hasard 5 à 20 questions dans les quiz des autres, sans jamais en croiser une de tes quiz ni d''un quiz que tu as déjà fini.');
