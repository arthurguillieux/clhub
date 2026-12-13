-- What people had already said they would bring becomes their dishes; an idea nobody took stays an idea.
INSERT INTO "nye_dish" ("meal_id", "name", "guest_id", "idea", "created_at")
SELECT "meal_id", "text", "guest_id", "guest_id" IS NULL, "created_at" FROM "nye_bring";
