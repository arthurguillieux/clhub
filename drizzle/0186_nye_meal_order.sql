-- Meals added by hand landed last in their day, whatever their moment: put each day back in order once.
-- From now on a new meal places itself by its name and the organizers move it as they like.
WITH named AS (SELECT "id", "edition_id", "day", "sort", lower(trim("label")) AS l FROM "nye_meal"),
ranked AS (
  SELECT "id", row_number() OVER (
    PARTITION BY "edition_id", "day"
    ORDER BY CASE
      WHEN l ~ '^petit.?d[eé]j' THEN 0 WHEN l ~ '^brunch' THEN 1 WHEN l ~ '^d[eé]j' THEN 2 WHEN l ~ '^go[uû]t' THEN 3
      WHEN l ~ '^ap[eé]ro' THEN 4 WHEN l ~ '^d[iî]n' THEN 5 WHEN l ~ '^soir' THEN 6 ELSE 7 END, "sort", "id"
  ) - 1 AS n FROM named
)
UPDATE "nye_meal" SET "sort" = ranked.n FROM ranked WHERE "nye_meal"."id" = ranked."id";
