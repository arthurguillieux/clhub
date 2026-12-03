-- Custom SQL migration file, put your code below! -- -- The Recos' « Je le note » becomes the Bibliothèque's « à lire »: every wish moves to shelf_entry (reco_wish stays, unused, until a later clean-up).
INSERT INTO "shelf_entry" ("reco_id", "member_id", "status", "created_at", "updated_at")
SELECT "reco_id", "member_id", 'a-lire', "created_at", "created_at" FROM "reco_wish"
ON CONFLICT ("reco_id", "member_id") DO NOTHING;
