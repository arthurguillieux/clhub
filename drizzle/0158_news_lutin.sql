-- Custom SQL migration file, put your code below! ---- The Saute-nuages hopper became an elf: fix the wording of the "Nouveautés" entry written the same day.
UPDATE "changelog_entry" SET "summary" = replace("summary", 'le sauteur est un dindon', 'le sauteur est un lutin') WHERE "summary" LIKE '%le sauteur est un dindon%';
