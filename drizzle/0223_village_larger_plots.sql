-- Custom SQL migration file, put your code below! --
-- The plots go from 12 cells to 16: every home decorated so far stays in the middle of its own, garden included.
UPDATE "village_home" SET
	"house" = "house"
		|| jsonb_build_object('hx', ("house"->>'hx')::numeric + 2, 'hy', ("house"->>'hy')::numeric + 2)
		|| (SELECT jsonb_object_agg(l, (
				SELECT coalesce(jsonb_agg(o || jsonb_build_object('x', (o->>'x')::numeric + 2, 'y', (o->>'y')::numeric + 2) ORDER BY n), '[]'::jsonb)
				FROM jsonb_array_elements("house"->l) WITH ORDINALITY AS t(o, n)))
			FROM unnest(ARRAY['yard', 'ystore']) AS l),
	"rev" = "rev" + 1
WHERE "house" IS NOT NULL;
