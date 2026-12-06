import { test, expect } from "@playwright/test";
import { Client } from "pg";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * « Ma bibliothèque, c'est tous mes objets »: a board game added to the Prêtothèque is also on the
 * Bibliothèque (several games for one member), and its fiche asks « J'aimerais y jouer » / « On y a joué »,
 * not « fini ».
 */
test("a game lent in the Prêtothèque is at home in the Bibliothèque", async ({ page }) => {
  const stamp = Date.now();
  for (const name of [`Azul préto ${stamp}`, `Dixit préto ${stamp}`]) {
    await page.goto("/pretotheque/new");
    await page.getByLabel("Quoi *").fill(name);
    await page.getByLabel("Rayon").selectOption("jeux");
    await page.getByRole("button", { name: /Ajouter|Publier|Enregistrer/ }).last().click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }

  // Both are on my shelves, « chez moi ».
  await page.goto("/bibliotheque");
  await page.getByRole("button", { name: "Affichage" }).click();
  await page.getByRole("button", { name: "Couvertures", exact: true }).click();
  await expect(page.getByText(`Azul préto ${stamp}`).first()).toBeVisible();
  await expect(page.getByText(`Dixit préto ${stamp}`).first()).toBeVisible();

  // The fiche of the game: the words of a game.
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const id = (await db.query("select id from reco where title = $1", [`Azul préto ${stamp}`])).rows[0].id as string;
  await page.goto(`/recos/${id}`);
  await expect(page.getByRole("button", { name: "J'aimerais y jouer" })).toBeVisible();
  await page.getByRole("button", { name: "On y a joué" }).click();
  await expect(page.getByText("Joué le")).toBeVisible();
  await expect(page.getByRole("button", { name: "En cours" })).toHaveCount(0);
  await expect(page.getByText("Fini le")).toHaveCount(0);

  // Clean up: the works, their shelf entries, the items and their activity.
  const ids = (await db.query("select id from reco where title like $1", [`% préto ${stamp}`])).rows.map((r) => r.id);
  await db.query("delete from activity where payload::text like $1", [`%préto ${stamp}%`]);
  await db.query("delete from shelf_entry where reco_id = any($1)", [ids]);
  await db.query("delete from reco where id = any($1)", [ids]);
  await db.query("delete from item_unit where item_id in (select id from item where name like $1)", [`% préto ${stamp}`]);
  await db.query("delete from item where name like $1", [`% préto ${stamp}`]);
  await db.end();
});
