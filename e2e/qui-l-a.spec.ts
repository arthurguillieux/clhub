import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * « Qui l'a ? » at the top of Partager: another member's drill to borrow, her jumper given away, a
 * book at her place (not lent), the same book recommended by her — and her discreet book never shown.
 */
test("qui l'a ? finds who lends, gives, has or recommends a thing", async ({ page }) => {
  const stamp = Date.now();
  const lea = `Léa ${stamp}`;
  const { memberId } = await createTestMember(lea, `e2e-lea-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  await db.query("insert into item (slug, owner_id, name, category, brand) values ($1, $2, $3, 'bricolage', 'Bosch')", [`perceuse-qla-${stamp}`, memberId, `Perceuse qla ${stamp}`]);
  await db.query("insert into don_listing (created_by_id, category_id, title, is_free) values ($1, (select id from don_category order by sort limit 1), $2, true)", [memberId, `Pull qla ${stamp}`]);
  const book = await db.query("insert into reco (shelf, title, creator) values ('roman', $1, 'Frank Herbert') returning id", [`Dune qla ${stamp}`]);
  await db.query("insert into shelf_entry (reco_id, member_id, status, owned) values ($1, $2, 'lu', true)", [book.rows[0].id, memberId]);
  await db.query("insert into reco_voice (reco_id, member_id) values ($1, $2)", [book.rows[0].id, memberId]);
  const hidden = await db.query("insert into reco (shelf, title) values ('roman', $1) returning id", [`Secret qla ${stamp}`]);
  await db.query("insert into shelf_entry (reco_id, member_id, status, owned, discreet) values ($1, $2, 'lu', true, true)", [hidden.rows[0].id, memberId]);
  await db.query("insert into recipe (created_by_id, title, ingredients, instructions) values ($1, $2, 'pommes de terre', 'Au four.')", [memberId, `Gratin qla ${stamp}`]);
  await db.end();

  await page.goto("/partager");
  const search = page.getByRole("searchbox", { name: "Que cherchez-vous ?" });
  const results = page.getByRole("region", { name: "Que cherchez-vous ?" });

  await search.fill(`perceuse qla ${stamp}`);
  await expect(results.getByRole("link", { name: `À emprunter chez ${lea}` })).toBeVisible();

  await search.fill(`pull qla ${stamp}`);
  await expect(results.getByRole("link", { name: `Donné par ${lea} · gratuit` })).toBeVisible();

  await search.fill(`gratin qla ${stamp}`);
  await expect(results.getByRole("link", { name: `La recette de ${lea}` })).toBeVisible();

  await search.fill(`dune qla ${stamp}`);
  await expect(results.getByText(`${lea} l'a à la maison`)).toBeVisible();
  await expect(results.getByText(`Recommandé par ${lea}`)).toBeVisible();
  await results.getByRole("link", { name: `Dune qla ${stamp}` }).click();
  await expect(page).toHaveURL(/\/recos\/[0-9a-f-]{36}$/);

  // Kept to herself: nobody else finds it.
  await page.goto("/partager");
  await page.getByRole("searchbox", { name: "Que cherchez-vous ?" }).fill(`secret qla ${stamp}`);
  await expect(page.getByText(/Rien au club pour « secret qla/)).toBeVisible();
});
