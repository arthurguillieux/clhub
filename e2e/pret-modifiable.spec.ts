import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";
const iso = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Loans that can be changed: the owner moves the dates of a loan of theirs (the borrower is told);
 * the borrower asks for others (the loan keeps its dates until the owner answers); an owner takes
 * an object out of the Prêtothèque.
 */
test("changing a loan's dates, asking for others, retiring an object", async ({ page }) => {
  const stamp = Date.now();
  const lea = `Léa ${stamp}`;
  const { memberId: leaId } = await createTestMember(lea, `e2e-pret-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
  const anItem = async (owner: string, name: string) => {
    const it = (await db.query("insert into item (slug, owner_id, name, category) values ($1, $2, $3, 'bricolage') returning id", [`${name.toLowerCase().replace(/\W+/g, "-")}-${stamp}`, owner, name])).rows[0].id as string;
    const unit = (await db.query("insert into item_unit (item_id) values ($1) returning id", [it])).rows[0].id as string;
    return { it, unit };
  };
  const mine = await anItem(me, `Ponceuse ${stamp}`);
  const hers = await anItem(leaId, `Tronçonneuse ${stamp}`);
  const loan = async (x: { it: string; unit: string }, borrower: string, start: number, end: number, status: string) =>
    (await db.query("insert into booking (item_id, unit_id, borrower_id, start_date, end_date, status) values ($1, $2, $3, $4, $5, $6) returning id", [x.it, x.unit, borrower, iso(start), iso(end), status])).rows[0].id as string;
  const given = await loan(mine, leaId, 20, 21, "approved"); // Léa borrows my sander
  const taken = await loan(hers, me, 30, 31, "approved"); // I borrow Léa's chainsaw

  await page.goto("/pretotheque/mine");
  // As the owner: the dates change at once, Léa is told.
  const lent = page.locator("div").filter({ hasText: `Ponceuse ${stamp}` }).filter({ has: page.getByRole("button", { name: "Changer les dates" }) }).last();
  await lent.getByRole("button", { name: "Changer les dates" }).click();
  await lent.getByLabel("Au").fill(iso(25));
  await lent.getByRole("button", { name: "Enregistrer les dates" }).click();
  await expect.poll(async () => (await db.query("select end_date::text as e from booking where id = $1", [given])).rows[0].e).toBe(iso(25));
  expect((await db.query("select 1 from notification where member_id = $1 and kind = 'booking.dates-changed-by-owner'", [leaId])).rowCount).toBe(1);

  // As the borrower: a request, the loan keeps its dates.
  const borrowed = page.locator("div").filter({ hasText: `Tronçonneuse ${stamp}` }).filter({ has: page.getByRole("button", { name: "Changer les dates" }) }).last();
  await borrowed.getByRole("button", { name: "Changer les dates" }).click();
  await borrowed.getByLabel("Au").fill(iso(33));
  await borrowed.getByRole("button", { name: "Envoyer la demande" }).click();
  await expect(page.getByText(`Demande en attente : du`)).toBeVisible();
  const row = (await db.query("select end_date::text as e, proposed_end_date::text as p from booking where id = $1", [taken])).rows[0];
  expect([row.e, row.p]).toEqual([iso(31), iso(33)]);

  // Retiring my sander: refused while... no, it's only lent for later — allowed; the loan is cancelled.
  await page.goto(`/pretotheque/ponceuse-${stamp}-${stamp}`);
  await page.getByText("Gérer mon objet").click();
  await page.getByRole("button", { name: "Retirer de la Prêtothèque" }).click();
  await page.getByRole("button", { name: "Retirer de la Prêtothèque" }).last().click();
  await expect(page.getByText("Retiré", { exact: true })).toBeVisible();
  expect((await db.query("select status from booking where id = $1", [given])).rows[0].status).toBe("cancelled");
  await page.getByRole("button", { name: "Remettre dans la Prêtothèque" }).click();
  await expect(page.getByText("Retiré", { exact: true })).toHaveCount(0);

  // Clean up.
  for (const x of [mine, hers]) {
    await db.query("delete from notification where payload::text like $1", [`%${stamp}%`]);
    await db.query("delete from activity where subject_ref in (select 'booking:' || id from booking where item_id = $1)", [x.it]);
    await db.query("delete from booking where item_id = $1", [x.it]);
    await db.query("delete from item_unit where item_id = $1", [x.it]);
    await db.query("delete from item where id = $1", [x.it]);
  }
  await db.query("delete from notification where member_id = $1", [leaId]);
  await db.end();
});
