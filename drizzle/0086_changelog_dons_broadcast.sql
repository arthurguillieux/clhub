-- Custom SQL migration file, put your code below! -- -- "Nouveautés" entry for the dons' « Prévenir tout le monde » (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-03', 'Cabanes à dons : sur ton annonce, le bouton « 📣 Prévenir tout le monde » envoie une notification à tout le club, sur l''accueil et sur le téléphone (une fois par annonce). Et la Prêtothèque perd ses étiquettes à imprimer, qui ne servaient pas.');
