-- Custom SQL migration file, put your code below! ---- Le Cube leaves the arcade for the Salon du Clhub (no score there): the scores, the badge and what they left behind go.
DELETE FROM "notification" WHERE "entity_ref" = 'achievement:cube-resolu';
DELETE FROM "activity" WHERE "subject_ref" IN ('arcade:cube', 'achievement:cube-resolu');
DELETE FROM "member_achievement" WHERE "achievement_key" = 'cube-resolu';
DELETE FROM "achievement" WHERE "key" = 'cube-resolu';
DELETE FROM "arcade_score" WHERE "game" = 'cube';
-- The earlier news line spoke of the arcade: it is corrected, and the Salon gets its own.
UPDATE "changelog_entry" SET "summary" = 'Le Cube a changé de maison : le Rubik''s Clhub vit désormais dans le Salon du Clhub.' WHERE "summary" LIKE 'Nouveau jeu dans la borne d''arcade : Le Cube%';
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-12', 'Nouveau : le Salon du Clhub, un coin calme et pastel pour chiller, sans chrono ni classement. On y trouve le Rubik''s Clhub (un tutoriel pour apprendre à résoudre le cube) et La pelote de laine, un casse-tête méditatif.');
