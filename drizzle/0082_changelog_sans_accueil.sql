-- Custom SQL migration file, put your code below! -- -- The Accueil button left the phone's bottom bar (the logo already leads home): the 01/12 Nouveauté no longer announces it.
UPDATE "changelog_entry" SET "summary" = replace("summary", ', et la barre du bas commence par Accueil.', '.') WHERE "entry_date" = '2026-12-01' AND "summary" LIKE 'L''accueil change : un bloc « Bientôt »%';
