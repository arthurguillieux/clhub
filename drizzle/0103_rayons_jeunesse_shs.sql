-- Custom SQL migration file, put your code below! --
-- Two new book shelves, « Livres pour enfants » (jeunesse) and « Sciences humaines » (shs): the
-- novels already in the club whose ISBN carries the code of a children's or a social sciences
-- house (CHILDREN_ISBN_CODES, SOCIAL_SCIENCE_ISBN_CODES in src/modules/recos/domain/library.ts)
-- move there. Their Prêtothèque objects stay « Livres ». Left alone when the same book is already
-- on that shelf (no twin).
UPDATE "reco" r SET "shelf" = 'jeunesse'
WHERE r."shelf" = 'roman' AND r."isbn" ~ '^9782(211|7470|7002|84420)'
  AND NOT EXISTS (SELECT 1 FROM "reco" o WHERE o."shelf" = 'jeunesse' AND o."isbn" = r."isbn");
--> statement-breakpoint
UPDATE "reco" r SET "shelf" = 'shs'
WHERE r."shelf" = 'roman' AND r."isbn" ~ '^9782(13|7071|7381|271|7492|343|37924|7535|35522|900818|200|10)'
  AND NOT EXISTS (SELECT 1 FROM "reco" o WHERE o."shelf" = 'shs' AND o."isbn" = r."isbn");
