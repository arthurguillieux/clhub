-- Custom SQL migration file, put your code below! --
-- The aquariums that were there before their water could turn green are clean today.
INSERT INTO "village_watering" ("home_id", "plant", "day")
SELECT "id", 'aqua#0', '2026-12-28' FROM "village_home" WHERE "house" -> 'items' @> '[{"k":"aqua"}]'
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- "Nouveautés" entries: the animals one adopts, and the view led by the mouse (see 0029).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-28', 'Au village, tu peux adopter des chats et des poissons, en plus des chiens, dans Personnaliser, puis Le foyer. Les chats vont où ils veulent : chez toi, dans les rues, ou sur le canapé des autres, et ils jouent avec les chiens qu''ils croisent. Les poissons vivent dans un bocal ou un aquarium : on les nourrit, et on passe un coup d''éponge quand l''eau verdit. Il ne leur arrive jamais rien. Le chat qui se posait comme un meuble a quitté la déco. Et le renard aime bien les chiens, finalement.'),
('2026-12-28', 'Sur ordinateur, le village se joue aussi au clavier et à la souris : ouvre la caméra à la souris (le bouton 🖱️ ou la touche C), regarde en bougeant la souris, avance avec Z Q S D, agis d''un clic ou avec E. Échap te rend la souris.');
