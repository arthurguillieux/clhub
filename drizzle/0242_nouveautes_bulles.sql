-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry for the bubbles for one member (see 0029).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-27', 'Au village, tes bulles peuvent maintenant s''adresser à une seule personne. Choisis « À quelqu''un » : elle seule verra ta phrase, au-dessus de ta tête si vous êtes au même endroit, sinon directement sur son écran, où qu''elle soit dans le CLHUB. Et elle peut te répondre de là.');
