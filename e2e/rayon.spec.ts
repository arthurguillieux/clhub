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

/** Going through one's shelves, a book moved to another rayon from its sheet: closed, the shelves are where they were. */
test("moving a book from its sheet keeps one's place on the shelves", async ({ page }) => {
  const stamp = Date.now();
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id;
  for (let i = 0; i < 40; i++) {
    const r = await db.query("insert into reco (shelf, title, creator) values ('roman', $1, 'Auteur') returning id", [`Défilé ${stamp} n°${String(i).padStart(2, "0")}`]);
    await db.query("insert into shelf_entry (reco_id, member_id, status) values ($1, $2, 'lu')", [r.rows[0].id, me]);
  }
  await db.end();

  await page.goto(`/bibliotheque#affichage=couvertures&vue=lu&q=D%C3%A9fil%C3%A9+${stamp}`);
  const cover = page.getByRole("link", { name: new RegExp(`Défilé ${stamp} n°30`) });
  await cover.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(200);
  await cover.click();
  const sheet = page.getByRole("dialog").filter({ has: page.getByRole("heading", { level: 1 }) });
  await sheet.getByRole("button", { name: "Ranger en BD" }).click();
  await expect(sheet.getByRole("button", { name: "Ranger en romans" })).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before - 50);
  await expect(cover).toBeInViewport();
});
