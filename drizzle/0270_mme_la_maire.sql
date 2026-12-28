-- Custom SQL migration file, put your code below! --
-- "Nouveautés" entry: the cat of the village has a name, an office and a portrait (see 0029).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-28', 'Le chat du village est une chatte, et elle s''appelle Mme la Maire. Son portrait officiel est accroché à côté de sa petite maison, au parc des enfants, avec sa devise : « La République, ch''est moi ». Elle a un cheveu sur la langue, inutile de le lui faire remarquer.');
