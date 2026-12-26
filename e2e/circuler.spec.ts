import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * Books going round the club: a series and its gaps, one's list crossing someone's shelves (and
 * « Demander à Léa »), Léa hearing that a book of her list is now at the member's, and the
 * bookshop's scan.
 */
test("series, lists crossing the club, asking, the bookshop", async ({ page }) => {
  const stamp = Date.now();
  const lea = `Léa ${stamp}`;
  const { memberId: leaId } = await createTestMember(lea, `e2e-circuler-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
  const work = async (title: string, isbn: string | null = null) => (await db.query("insert into reco (shelf, title, creator, isbn) values ('bd', $1, 'Autrice', $2) returning id", [title, isbn])).rows[0].id as string;
  const entry = (recoId: string, memberId: string, status: string | null, owned: boolean) =>
    db.query("insert into shelf_entry (reco_id, member_id, status, owned) values ($1, $2, $3, $4)", [recoId, memberId, status, owned]);
  // A series: tome 1 at mine, tome 2 at Léa's, tome 4 read by me, nobody has tome 3.
  const series = `Série e2e ${stamp}`;
  const t1 = await work(`${series}, tome 1`);
  const t2 = await work(`${series}, tome 2`);
  const t4 = await work(`${series}, tome 4`);
  await entry(t1, me, "lu", true);
  await entry(t2, leaId, "lu", true);
  await entry(t4, me, "lu", false);
  // On my list, at Léa's.
  const wanted = await work(`Envie e2e ${stamp}`);
  await entry(wanted, me, "a-lire", false);
  await entry(wanted, leaId, null, true);
  // On Léa's list: a novel I'm about to say I have.
  const hers = (await db.query("insert into reco (shelf, title, creator) values ('roman', $1, 'Autrice') returning id", [`Son envie e2e ${stamp}`])).rows[0].id as string;
  await entry(hers, leaId, "a-lire", false);
  // In the bookshop: a book Léa has.
  const shop = await work(`Librairie e2e ${stamp}`, "9782070360246");
  await entry(shop, leaId, null, true);
  await db.end();

  // The series on a tome's fiche.
  await page.goto(`/recos/${t1}`);
  const block = page.getByRole("region", { name: "La série" });
  await expect(block.getByRole("link", { name: "Tome 2, chez " + lea })).toBeVisible();
  await expect(block.getByText(`tome 2 (chez ${lea})`)).toBeVisible();
  await expect(block.getByText("Personne au club n'a le tome 3.")).toBeVisible();

  // My list crosses the club; I ask Léa.
  await page.goto("/bibliotheque");
  await page.getByText("Un livre de ta liste est chez quelqu'un du club").click();
  await page.getByRole("button", { name: `Demander à ${lea}` }).click();
  await expect(page.getByText(`demandé à ${lea} ✓`)).toBeVisible();

  // I have Léa's wanted novel: she hears of it.
  await page.goto("/bibliotheque/ajouter");
  await page.getByText("Romans", { exact: true }).click();
  await page.getByLabel("Le titre").fill(`Son envie e2e ${stamp}`);
  await page.getByLabel("Écrit par").fill("Autrice");
  await page.getByLabel("Je l’ai chez moi").check();
  await page.getByLabel(/Je veux bien le prêter/).uncheck();
  await page.getByRole("button", { name: "Ajouter à ma bibliothèque" }).click();
  await expect(page).toHaveURL(/\/recos\/[0-9a-f-]{36}$/);

  const check = new Client({ connectionString: E2E_DB_URL });
  await check.connect();
  const notes = (await check.query("select kind, payload from notification where member_id = $1 order by created_at", [leaId])).rows;
  await check.end();
  expect(notes.map((n) => n.kind)).toEqual(["library.ask", "library.crossing"]);
  expect(notes[1].payload.text).toContain(`Son envie e2e ${stamp}`);

  // The bookshop: Léa has it, no need to buy it; noted on my list.
  await page.goto("/bibliotheque/en-librairie");
  // Typed before the page listens, it would be forgotten.
  const search = page.getByRole("button", { name: "Chercher" });
  await expect(async () => {
    await page.getByLabel("L'ISBN du livre").fill("");
    await page.getByLabel("L'ISBN du livre").fill("978-2-07-036024-6");
    await expect(search).toBeEnabled({ timeout: 1000 });
  }).toPass();
  await search.click();
  await expect(page.getByRole("status").filter({ hasText: `${lea} l'a : pas besoin de l'acheter !` })).toBeVisible();
  await page.getByRole("button", { name: "Je le note" }).click();
  await expect(page.getByText("Noté dans ta liste ✓")).toBeVisible();
});
