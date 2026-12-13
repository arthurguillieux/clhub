-- The meals named the old way (« Soir », « 31 au soir », « Midi »…) join the day's new ones: what was
-- entered there (dishes, menu, who comes) moves over, then the emptied meal goes. Alone on its day,
-- it is only renamed.
DO $$
DECLARE
  old record;
  wanted text;
  target uuid;
  letter constant text := '[^a-zàâäéèêëîïôöùûüç]';
BEGIN
  FOR old IN SELECT * FROM "nye_meal" ORDER BY "edition_id", "day", "sort" LOOP
    wanted := CASE
      WHEN lower(old.label) ~ 'ap[ée]ro|go[ûu]ter|apr[èe]s|brunch' THEN NULL
      WHEN lower(old.label) ~ ('(^|' || letter || ')soir($|' || letter || ')') THEN 'Dîner'
      WHEN lower(old.label) ~ ('(^|' || letter || ')midi($|' || letter || ')') THEN 'Déjeuner'
      WHEN lower(old.label) ~ ('(^|' || letter || ')matin($|' || letter || ')') THEN 'Petit déjeuner'
    END;
    CONTINUE WHEN wanted IS NULL;
    SELECT "id" INTO target FROM "nye_meal"
      WHERE "edition_id" = old.edition_id AND "day" = old.day AND "label" = wanted AND "id" <> old.id
      ORDER BY "sort", "id" LIMIT 1;
    IF target IS NULL THEN
      UPDATE "nye_meal" SET "label" = wanted WHERE "id" = old.id;
      CONTINUE;
    END IF;
    UPDATE "nye_dish" SET "meal_id" = target WHERE "meal_id" = old.id;
    UPDATE "nye_bring" SET "meal_id" = target WHERE "meal_id" = old.id;
    UPDATE "nye_meal" SET "menu" = concat_ws(E'\n', nullif("menu", ''), nullif(old.menu, '')) WHERE "id" = target;
    UPDATE "nye_guest" SET "meals" = ("meals" - old.id::text - target::text) || to_jsonb(target::text)
      WHERE "edition_id" = old.edition_id AND "meals" ? old.id::text;
    UPDATE "nye_guest" SET "closed_meals" = "closed_meals" - old.id::text
      WHERE "edition_id" = old.edition_id AND "closed_meals" ? old.id::text;
    DELETE FROM "nye_meal" WHERE "id" = old.id;
  END LOOP;
END $$;
--> statement-breakpoint
-- "Nouveautés" entry (see 0029 for why entries go through migrations).
INSERT INTO "changelog_entry" ("entry_date", "summary") VALUES
('2026-12-13', 'Nouvel an : les organisateurs peuvent ajouter un plat au nom de quelqu''un, et ce qui était sur les repas « soir » et « midi » a rejoint les dîners et déjeuners.');
