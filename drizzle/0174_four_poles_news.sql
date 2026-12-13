-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-13', 'Le CLHUB passe à quatre rubriques : les potlucks et le nouvel an sont dans Se retrouver, les recettes dans Partager, et Célébrer se consacre aux cadeaux. Et pour le nouvel an, les organisateurs choisissent désormais à quels repas chacun est invité, pas seulement quels jours.');
--> statement-breakpoint
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-13', 'Nouvel an, dans les réglages : les organisateurs écrivent leur propre mail d''invitation (et s''en envoient un essai), et peuvent envoyer une info à tous les invités, ou seulement à ceux qui viennent ou n''ont pas répondu.');
