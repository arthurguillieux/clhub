-- The « en construction » signs let every admin through: nobody is chosen for it any more (data/builder.ts).
DELETE FROM "club_setting" WHERE "key" = 'village.builder';
