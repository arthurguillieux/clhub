import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * A book in the wrong rayon, on a fiche someone else made: whoever has it on their shelves puts it
 * right (« Ranger en BD »), without being able to change the rest of the fiche.
 */
test("a member moves someone else's fiche from novels to comics", async ({ page }) => {
  const stamp = Date.now();
  const title = `Autre-Monde e2e ${stamp}`;
  const { memberId: lea } = await createTestMember(`Léa ${stamp}`, `e2e-rayon-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const work = await db.query("insert into reco (shelf, title, creator, created_by_id) values ('roman', $1, 'Maxime Chattam', $2) returning id", [title, lea]);
  const id = work.rows[0].id as string;
  await db.query(`insert into shelf_entry (reco_id, member_id, status) select $1, m.id, 'lu' from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`, [id]);
  await db.end();

  await page.goto(`/recos/${id}`);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("link", { name: "Modifier la fiche" })).toHaveCount(0);
  await page.getByRole("button", { name: "Ranger en BD" }).click();
  await expect(page.getByRole("button", { name: "Ranger en romans" })).toBeVisible();
  await expect(page.getByText("BD / Manga", { exact: true }).first()).toBeVisible();
  // And to the new book shelves.
  await page.getByRole("button", { name: "Ranger en sciences humaines" }).click();
  await expect(page.getByRole("button", { name: "Ranger en BD" })).toBeVisible();
  await expect(page.getByText("Sciences humaines", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Ranger en BD" }).click();
  await expect(page.getByRole("button", { name: "Ranger en sciences humaines" })).toBeVisible();

  // On one's shelves too: in the « BD / Manga » rayon now.
  await page.goto("/bibliotheque");
  await expect(page.getByRole("region", { name: "Vue d’ensemble" }).getByRole("button", { name: /BD \/ Manga/ })).toBeVisible();
});
