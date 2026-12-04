-- Custom SQL migration file, put your code below! --
-- Three more book shelves split from the coarse ones: manga and comics out of « BD », practical
-- books out of « Romans », by the ISBN code of a house that makes nothing else
-- (MANGA_ISBN_CODES, AMERICAN_COMICS_ISBN_CODES, PRACTICAL_ISBN_CODES in
-- src/modules/recos/domain/library.ts). Left alone when the same book is already there (no twin).
-- The rest is sorted by a new Babelio import (the publisher's name) or by hand on the fiche.
UPDATE "reco" r SET "shelf" = 'manga'
WHERE r."shelf" = 'bd' AND r."isbn" ~ '^9782(8116|35592|35142)'
  AND NOT EXISTS (SELECT 1 FROM "reco" o WHERE o."shelf" = 'manga' AND o."isbn" = r."isbn");
--> statement-breakpoint
UPDATE "reco" r SET "shelf" = 'comics'
WHERE r."shelf" = 'bd' AND r."isbn" ~ '^9782(36577|37887|37578|9560165)'
  AND NOT EXISTS (SELECT 1 FROM "reco" o WHERE o."shelf" = 'comics' AND o."isbn" = r."isbn");
--> statement-breakpoint
UPDATE "reco" r SET "shelf" = 'pratique'
WHERE r."shelf" = 'roman' AND r."isbn" ~ '^9782(501|212|263|03)'
  AND NOT EXISTS (SELECT 1 FROM "reco" o WHERE o."shelf" = 'pratique' AND o."isbn" = r."isbn");
