-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the seasonal décors (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-25', 'Tout le CLHUB se met en habit de saison : guirlande, neige et couleurs de Noël sur toutes les pages jusqu''au 6 janvier, et d''autres décors viendront. Tu préfères le CLHUB de toujours ? Paramètres › Apparence, décoche « Les décors de saison ».');
