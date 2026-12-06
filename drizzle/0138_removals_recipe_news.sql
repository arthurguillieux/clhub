-- Arthur's gingerbread, added at his request (half the sugar), with its gluten-free version. The author is the
-- club's admin of that name; on a database without one, nothing is added.
WITH author AS (
  SELECT m.id FROM "member" m JOIN "user" u ON u.id = m.user_id
  WHERE m.role = 'admin' AND u.name ILIKE '%arthur%'
  ORDER BY m.member_number LIMIT 1
), added AS (
  INSERT INTO "recipe" ("created_by_id", "title", "equipment", "servings", "prep_minutes", "cook_minutes", "dietary_tags", "ingredients", "instructions", "gf_ingredients", "gf_instructions")
  SELECT author.id, 'Pain d''épices moelleux', 'Moule à cake (29 × 10 cm), fouet', 8, 5, 40, '["vegetarien"]'::jsonb,
'240 g de farine de blé
250 ml de lait
80 g de sucre en poudre
80 g de miel liquide
1 c. à café de quatre-épices
1 c. à café de bicarbonate de soude
1 pincée de sel
1/2 c. à café de gingembre et 1/2 c. à café de cannelle moulue (facultatif)',
'1. Préchauffer le four à 180 °C.
2. Tiédir le lait (casserole ou 2 minutes au micro-ondes), puis y faire fondre le miel en mélangeant.
3. Dans un saladier, mélanger la farine, le sucre, le bicarbonate, les épices et le sel.
4. Verser le lait au miel petit à petit en fouettant, jusqu''à une pâte lisse.
5. Verser dans le moule à cake et enfourner 40 minutes à 180 °C.
6. Piquer le centre avec un couteau : s''il ressort propre, c''est cuit, sinon remettre 2 à 3 minutes.
7. Laisser refroidir avant de déguster.',
'120 g de farine de riz
60 g de maïzena
60 g de farine de maïs
1 œuf, pour lier
250 ml de lait
80 g de sucre en poudre
80 g de miel liquide
1 c. à café de quatre-épices
1 c. à café de bicarbonate de soude
1 pincée de sel
1/2 c. à café de gingembre et 1/2 c. à café de cannelle moulue (facultatif)',
'1. Tiédir le lait (casserole ou 2 minutes au micro-ondes), puis y faire fondre le miel en mélangeant.
2. Dans un saladier, mélanger les trois farines, le sucre, le bicarbonate, les épices et le sel.
3. Verser le lait au miel petit à petit en fouettant, jusqu''à une pâte lisse.
4. Ajouter l''œuf et fouetter encore.
5. Laisser reposer la pâte 20 minutes, le temps que les farines s''hydratent.
6. Pendant ce temps, préchauffer le four à 180 °C.
7. Verser dans le moule à cake et enfourner 40 minutes à 180 °C.
8. Piquer le centre avec un couteau : s''il ressort propre, c''est cuit, sinon remettre 2 à 3 minutes.
9. Laisser refroidir avant de déguster.'
  FROM author
  RETURNING "id", "created_by_id", "title"
)
INSERT INTO "activity" ("section", "kind", "actor_id", "subject_ref", "payload")
  SELECT 'recettes', 'recipe.added', "created_by_id", 'recipe:' || "id", jsonb_build_object('title', "title") FROM added;--> statement-breakpoint
-- "Nouveautés" entries (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Ce que tu ajoutes au CLHUB, tu peux maintenant le retirer toi-même : un nouvel an (depuis la liste ou ses Réglages), un potluck que tu organises, une annonce de don, une recette, ton avis, ton commentaire ou ton signalement sur un objet, une demande de coup de main, une recherche, un chantier, un objet jamais prêté, les résultats d''une soirée quiz, quelqu''un invité par erreur à un anniversaire, ta photo de profil. Le CLHUB dit toujours ce qui part avec, et prévient les membres qui comptaient dessus.'),
('2026-12-06', 'Nos recettes : une recette peut avoir sa version sans gluten. Un bouton passe de l''une à l''autre, ce qui change est surligné, et le filtre « Sans gluten » la trouve. Pour en ajouter une à ta recette : « Modifier », puis « Ajouter une version sans gluten ». Premier exemple : le pain d''épices moelleux.');
