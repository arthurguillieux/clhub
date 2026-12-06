import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";
const iso = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

/**
 * « Besoin d'un coup de main ? »: I ask (things and people), Léa offers her trailer and her arms, I pick
 * (a confirmed loan in the Prêtothèque) and say thanks; and I answer a call of Léa's.
 */
test("asking for a hand, answering one", async ({ page }) => {
  const stamp = Date.now();
  const lea = `Léa ${stamp}`;
  const { memberId: leaId } = await createTestMember(lea, `e2e-coup-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
  // Léa's trailer, in the Prêtothèque.
  const trailer = (await db.query("insert into item (slug, owner_id, name, category) values ($1, $2, $3, 'bricolage') returning id", [`remorque-${stamp}`, leaId, `Remorque ${stamp}`])).rows[0].id as string;
  await db.query("insert into item_unit (item_id) values ($1)", [trailer]);

  // The call.
  await page.goto("/pretotheque/coup-de-main");
  await page.getByRole("link", { name: "Besoin d'un coup de main ?" }).first().click();
  await page.getByLabel("Pour quoi faire ? *").fill(`Déménagement ${stamp}`);
  await page.getByLabel("Quel jour ? *").fill(iso(9));
  await page.getByLabel("Où ? (facultatif)").fill("Rue des Lilas");
  await page.getByLabel("Un objet par ligne.").fill(`Remorque ${stamp}\nSangles ${stamp}`);
  await page.getByRole("button", { name: "+ Un diable" }).click();
  await page.getByLabel("Combien de personnes ?").fill("3");
  await page.getByLabel("Pour faire quoi ?").fill("Porter les cartons");
  await page.getByRole("button", { name: "Prévenir tout le club" }).click();
  await expect(page).toHaveURL(/\/pretotheque\/coup-de-main\/[0-9a-f-]{36}$/);
  const requestId = page.url().split("/").pop()!;
  await expect(page.getByRole("heading", { name: `Déménagement ${stamp}` })).toBeVisible();
  await expect(page.getByText("0 sur 3 trouvé", { exact: true })).toBeVisible();
  await expect(page.getByText("0 sur 3", { exact: true })).toBeVisible();

  // Léa was told, in the call's words.
  const [told] = (await db.query("select payload from notification where member_id = $1 and kind = 'help.asked'", [leaId])).rows;
  expect(told.payload.text).toContain("a besoin d'un coup de main");
  expect(told.payload.text).toContain("3 personnes · ");

  // Léa answers: her trailer, her arms.
  const things = (await db.query("select id, name from help_item where request_id = $1", [requestId])).rows as { id: string; name: string }[];
  const thing = things.find((t) => t.name === `Remorque ${stamp}`)!;
  await db.query("insert into help_offer (request_id, help_item_id, member_id, item_id, how, note) values ($1, $2, $3, $4, 'have', 'attelage inclus')", [requestId, thing.id, leaId, trailer]);
  await db.query("insert into help_offer (request_id, member_id, how) values ($1, $2, 'hands')", [requestId, leaId]);
  await page.reload();
  await expect(page.getByText(`${lea} — son « Remorque ${stamp} » (Prêtothèque) · « attelage inclus »`)).toBeVisible();
  await expect(page.getByText("1 sur 3", { exact: true })).toBeVisible();

  // I pick it: the loan is confirmed in the Prêtothèque.
  await page.getByRole("button", { name: "Choisir" }).click();
  await expect(page.getByText(`✓ chez ${lea} — réservé dans la Prêtothèque`)).toBeVisible();
  const loan = (await db.query("select status from booking where item_id = $1 and borrower_id = $2", [trailer, me])).rows[0];
  expect(loan.status).toBe("approved");

  // Thanks.
  await page.getByRole("button", { name: "C'est bon, merci !" }).click();
  await expect(page.getByText("Terminé")).toBeVisible();

  // Léa's own call: I answer it.
  const hers = (await db.query("insert into help_request (requester_id, title, starts_on, people_needed) values ($1, $2, $3, 2) returning id", [leaId, `Barbecue ${stamp}`, iso(12)])).rows[0].id as string;
  const grill = (await db.query("insert into help_item (request_id, name) values ($1, $2) returning id", [hers, `Grand barbecue ${stamp}`])).rows[0].id as string;
  await page.goto("/pretotheque/coup-de-main");
  await expect(page.getByRole("link", { name: new RegExp(`Barbecue ${stamp}`) })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(`Barbecue ${stamp}`) }).click();
  await page.getByRole("button", { name: "J'ai ça, ou je peux le trouver" }).click();
  await page.getByLabel("Je peux le trouver : un ami, un parent").check();
  await page.getByRole("button", { name: "Proposer ça" }).click();
  await expect(page.getByText("✓ Tu as proposé : je peux le trouver (ami, parent)")).toBeVisible();
  await page.getByRole("button", { name: "Je viens" }).click();
  await expect(page.getByText("✓ Tu viens")).toBeVisible();
  const heard = (await db.query("select payload from notification where member_id = $1 and kind = 'help.offer' order by created_at", [leaId])).rows;
  expect(heard).toHaveLength(2);
  expect(grill).toBeTruthy();

  // Clean up: everything this test made, and the notifications it sent to the whole club.
  for (const id of [requestId, hers]) {
    await db.query("delete from notification where entity_ref = $1", [`help:${id}`]);
    await db.query("delete from help_request where id = $1", [id]);
  }
  await db.query("delete from activity where subject_ref in (select 'booking:' || id from booking where item_id = $1)", [trailer]);
  await db.query("delete from booking where item_id = $1", [trailer]);
  await db.query("delete from item_unit where item_id = $1", [trailer]);
  await db.query("delete from item where id = $1", [trailer]);
  await db.end();
});
