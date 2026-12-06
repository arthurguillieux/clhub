import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/** A game night from the club's shelves: two games ticked, on the agenda with who brings what, Léa told. */
test("a game night made from the club's board games", async ({ page }) => {
  const stamp = Date.now();
  const lea = `Léa ${stamp}`;
  const { memberId: leaId } = await createTestMember(lea, `e2e-jeux-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
  const game = async (title: string, owner: string) => {
    const id = (await db.query("insert into reco (shelf, title) values ('jeu-societe', $1) returning id", [title])).rows[0].id;
    await db.query("insert into shelf_entry (reco_id, member_id, owned) values ($1, $2, true)", [id, owner]);
  };
  await game(`Azul ${stamp}`, leaId);
  await game(`Dixit ${stamp}`, me);
  await db.end();

  await page.goto("/jouer");
  await page.getByRole("link", { name: /Organiser une soirée jeux/ }).click();
  await page.getByLabel("Chercher un jeu").fill(String(stamp));
  await page.getByLabel(`Choisir Azul ${stamp}`).check();
  await page.getByLabel(`Choisir Dixit ${stamp}`).check();
  await page.getByLabel("Le nom de la soirée").fill(`Soirée jeux ${stamp}`);
  await page.getByRole("button", { name: "Mettre la soirée à l'agenda" }).click();
  await expect(page).toHaveURL(/\/agenda\?month=/);
  await expect(page.getByText(`Soirée jeux ${stamp}`).first()).toBeVisible();

  const check = new Client({ connectionString: E2E_DB_URL });
  await check.connect();
  const ev = (await check.query("select description from club_event where title = $1", [`Soirée jeux ${stamp}`])).rows[0];
  const note = (await check.query("select kind, payload from notification where member_id = $1", [leaId])).rows[0];
  await check.end();
  expect(ev.description).toBe(`Au programme : Azul ${stamp} (${lea} l'apporte), Dixit ${stamp} (je l'apporte).`);
  expect(note.kind).toBe("jeux.bring");
  expect(note.payload.titles).toEqual([`Azul ${stamp}`]);
});
