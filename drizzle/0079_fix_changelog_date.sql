-- Custom SQL migration file, put your code below! -- -- The recos' top 3 entry was dated the day after it shipped (2026-12-02 instead of 2026-12-01).
UPDATE "changelog_entry" SET "entry_date" = '2026-12-01' WHERE "entry_date" = '2026-12-02' AND "summary" LIKE 'Les recos : chacun peut maintenant mettre ses 3 préférés%';
