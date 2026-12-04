import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * « Mon foyer »: Léa asks, the member says yes — one Bibliothèque, « Notre bibliothèque »: what she
 * has at home is « Chez nous », what she read stays hers (shown when one turns to her). Leaving the
 * household splits them again.
 */
test("two members who live together share what they have at home", async ({ page }) => {
  const stamp = Date.now();
  const lea = `Léa ${stamp}`;
  const book = `Le livre de Léa ${stamp}`;
  const { memberId: leaId } = await createTestMember(lea, `e2e-foyer-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
  // Earlier runs: the e2e member lives with nobody.
  await db.query("delete from household where id in (select household_id from household_member where member_id = $1)", [me]);
  const work = await db.query("insert into reco (shelf, title, creator) values ('roman', $1, 'Camille Test') returning id", [book]);
  await db.query("insert into shelf_entry (reco_id, member_id, status, owned) values ($1, $2, 'lu', true)", [work.rows[0].id, leaId]);
  await db.query("insert into household_invite (from_id, to_id) values ($1, $2)", [leaId, me]);
  await db.end();

  await page.goto("/settings");
  await page.getByRole("link", { name: /Mon foyer/ }).click();
  await expect(page.getByText(/te propose de vivre ensemble au CLHUB/)).toContainText(lea);
  await page.getByRole("button", { name: `Oui, je vis avec ${lea}` }).click();
  await expect(page.getByText(new RegExp(`Tu vis avec ${lea}`))).toBeVisible();

  // One Bibliothèque: her book is « Chez nous », not among what I finished.
  await page.getByRole("link", { name: "Ouvrir notre bibliothèque ›" }).click();
  await expect(page.getByRole("heading", { name: "Notre bibliothèque" })).toBeVisible();
  await expect(page.getByRole("region", { name: /^Chez nous, \d+/ }).getByRole("button", { name: new RegExp(book) })).toBeVisible();
  await expect(page.getByRole("region", { name: /^Finis, / }).getByRole("button", { name: new RegExp(book) })).toHaveCount(0);

  // Turned to Léa: the same home, her reading.
  await page.getByRole("group", { name: "Les lectures de" }).getByRole("link", { name: lea }).click();
  await expect(page).toHaveURL(new RegExp(`/bibliotheque/de/${leaId}`));
  await expect(page.getByRole("heading", { name: "Notre bibliothèque" })).toBeVisible();
  await expect(page.getByRole("region", { name: /^Finis, / }).getByRole("button", { name: new RegExp(book) })).toBeVisible();

  // Leaving: my own again.
  await page.goto("/settings/foyer");
  await page.getByRole("button", { name: "Quitter le foyer" }).click();
  await page.getByRole("button", { name: "Quitter le foyer" }).click();
  await expect(page.getByLabel("Tu vis avec…")).toBeVisible();
  await page.goto("/bibliotheque");
  await expect(page.getByRole("heading", { name: "Ma bibliothèque" })).toBeVisible();
  await expect(page.getByRole("button", { name: new RegExp(book) })).toHaveCount(0);
});
