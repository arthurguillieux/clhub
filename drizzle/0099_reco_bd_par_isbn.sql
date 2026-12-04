-- Custom SQL migration file, put your code below! --
-- Books imported as novels that are comics: their ISBN carries the code of a publisher that only
-- makes comics (COMIC_ISBN_CODES in src/modules/recos/domain/library.ts, checked on a real
-- library). Moved to the BD shelf, and the Prêtothèque objects made from them to « BD ». Left
-- alone when a BD fiche with the same ISBN already exists (no twin).
UPDATE "item" SET "category" = 'bd'
WHERE "category" = 'livres' AND "id" IN (
  SELECT e."item_id" FROM "shelf_entry" e JOIN "reco" r ON r."id" = e."reco_id"
  WHERE e."item_id" IS NOT NULL AND r."shelf" = 'roman' AND r."isbn" ~ '^9782(7316|7234|344|331|203|205|505|87129|413|7560|84789|84055|86967|7493|8001|8082|8036|8102|36981|302|7548|35910|8189|35078|35207|85815|36577|8094|8222|38046|37887|37578|487|35212|36846|36481|8116|35592|35142)'
    AND NOT EXISTS (SELECT 1 FROM "reco" o WHERE o."shelf" = 'bd' AND o."isbn" = r."isbn")
);
--> statement-breakpoint
UPDATE "reco" r SET "shelf" = 'bd'
WHERE r."shelf" = 'roman' AND r."isbn" ~ '^9782(7316|7234|344|331|203|205|505|87129|413|7560|84789|84055|86967|7493|8001|8082|8036|8102|36981|302|7548|35910|8189|35078|35207|85815|36577|8094|8222|38046|37887|37578|487|35212|36846|36481|8116|35592|35142)'
  AND NOT EXISTS (SELECT 1 FROM "reco" o WHERE o."shelf" = 'bd' AND o."isbn" = r."isbn");