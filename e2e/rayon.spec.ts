import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * A book in the wrong rayon, on a fiche someone else made: whoever has it on their shelves puts it
 * right (« Rayon : BD »), without being able to change the rest of the fiche.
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
  const rayon = page.locator("#move-shelf");
  await expect(rayon).toHaveValue("roman");
  await rayon.selectOption("bd");
  await expect(rayon).toHaveValue("bd");
  await expect(rayon).toBeEnabled();
  // And to the other book shelves.
  await rayon.selectOption("manga");
  await expect(rayon).toHaveValue("manga");
  await expect(page.getByText("Manga", { exact: true }).first()).toBeVisible();
  await expect(rayon).toBeEnabled();
  await rayon.selectOption("bd");
  await expect(rayon).toHaveValue("bd");

  // On one's shelves too: in the « BD » rayon now.
  await page.goto("/bibliotheque");
  await expect(page.getByRole("region", { name: "Vue d’ensemble" }).getByRole("button", { name: /\bBD \d/ })).toBeVisible();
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
  await sheet.locator("#move-shelf").selectOption("bd");
  await expect(sheet.locator("#move-shelf")).toHaveValue("bd");
  await expect(sheet.locator("#move-shelf")).toBeEnabled();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before - 50);
  await expect(cover).toBeInViewport();
});
