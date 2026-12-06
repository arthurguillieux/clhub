-- Custom SQL migration file, put your code below! --
-- Books, comics, films, games and albums already in the Prêtothèque join their owner's Bibliothèque
-- (« chez moi »), as new ones do now (shelveItem in modules/recos/data/library.ts). Idempotent.
DO $$
DECLARE
  it RECORD;
  work_id uuid;
  target text;
BEGIN
  FOR it IN
    SELECT i.id, i.owner_id, i.name, i.category, i.photo_path
    FROM item i
    WHERE i.category IN ('livres', 'bd', 'films', 'jeux-video', 'jeux', 'musique')
      AND i.status <> 'retired'
      AND NOT EXISTS (SELECT 1 FROM shelf_entry se WHERE se.item_id = i.id)
  LOOP
    target := CASE it.category
      WHEN 'livres' THEN 'roman'
      WHEN 'bd' THEN 'bd'
      WHEN 'films' THEN 'film'
      WHEN 'jeux-video' THEN 'jeu-video'
      WHEN 'jeux' THEN 'jeu-societe'
      ELSE 'musique'
    END;
    work_id := NULL;
    SELECT r.id INTO work_id
    FROM reco r
    WHERE lower(trim(r.title)) = lower(trim(it.name))
      AND (r.shelf = target
           OR (it.category IN ('livres', 'bd') AND r.shelf IN ('roman', 'bd', 'manga', 'comics', 'jeunesse', 'shs', 'pratique', 'beaux-livres', 'poesie-theatre')))
    ORDER BY r.created_at
    LIMIT 1;
    IF work_id IS NULL THEN
      INSERT INTO reco (shelf, title, image_path, created_by_id)
      VALUES (target, it.name, CASE WHEN it.photo_path ~* '^https?:' THEN NULL ELSE it.photo_path END, it.owner_id)
      RETURNING id INTO work_id;
    END IF;
    -- Already lent by this member from the library (or a household copy): leave it alone.
    IF NOT EXISTS (SELECT 1 FROM shelf_entry se WHERE se.reco_id = work_id AND se.member_id = it.owner_id AND se.item_id IS NOT NULL) THEN
      INSERT INTO shelf_entry (reco_id, member_id, owned, item_id)
      VALUES (work_id, it.owner_id, true, it.id)
      ON CONFLICT (reco_id, member_id) DO UPDATE SET owned = true, item_id = EXCLUDED.item_id, updated_at = now();
    END IF;
  END LOOP;
END $$;
--> statement-breakpoint
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-06', 'Ma bibliothèque, c''est tous mes objets : un livre, une BD, un film, un jeu ou un album ajouté à la Prêtothèque est aussi « chez moi » dans ta Bibliothèque, et ceux qui y étaient déjà y ont été rangés. Sur la fiche d''un jeu de société, la question devient « J''aimerais y jouer » / « On y a joué ».'),
('2026-12-06', 'Les séries restent groupées dans ta Bibliothèque, tome 1, tome 2, tome 3… dans l''ordre, quel que soit le classement. Et les grosses photos de ton téléphone passent enfin pour ta photo de profil.');
