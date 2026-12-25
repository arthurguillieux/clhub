-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the children's profiles (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-25', 'Tes enfants ont leur place au CLHUB : crée leur profil dans Paramètres › Mon foyer, sans compte ni mot de passe. Coche-les quand ils viennent à un potluck, leur régime est pris en compte, et ajoute-les à un Secret Santa : c''est toi qui reçois leurs mails et qui tiens leur page.');
