import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * Filling the Prêtothèque without the chore: the garage tour (tick, done), the express fiche (a
 * name, the shelf guessed), « J'ai le même » on someone else's thing.
 */
test("the garage tour, the express fiche and « J'ai le même »", async ({ page }) => {
  const stamp = Date.now();
  const lea = `Léa ${stamp}`;
  const { memberId: leaId } = await createTestMember(lea, `e2e-garage-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  await db.query("delete from item where owner_id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1) and name in ('Perceuse-visseuse', 'Tondeuse', 'Appareil à raclette')");
  await db.query("insert into item (slug, owner_id, name, category, safety_notes) values ($1, $2, $3, 'bricolage', 'Lunettes conseillées.')", [`meuleuse-${stamp}`, leaId, `Meuleuse ${stamp}`]);
  await db.end();

  // The garage tour: three ticks, one button.
  await page.goto("/pretotheque");
  await page.getByRole("link", { name: "Ajouter un objet" }).click();
  await page.getByRole("link", { name: "Fais le tour du garage" }).click();
  for (const thing of ["Perceuse-visseuse", "Tondeuse", "Appareil à raclette"]) await page.getByText(thing, { exact: true }).click();
  await page.getByRole("button", { name: "Mettre ces 3 objets dans la Prêtothèque" }).click();
  await expect(page).toHaveURL(/\/pretotheque\/mine/);
  await expect(page.getByText("Perceuse-visseuse").first()).toBeVisible();
  // Back on the tour: already there.
  await page.goto("/pretotheque/tour-du-garage");
  await expect(page.getByText("✓ Tondeuse")).toBeVisible();

  // The express fiche: a name, the shelf follows it.
  await page.goto("/pretotheque/new");
  await page.getByLabel("Quoi *").fill(`Shampouineuse ${stamp}`);
  await expect(page.getByLabel("Rayon")).toHaveValue("menage");
  await page.getByRole("button", { name: /Ajouter|Publier|Enregistrer/ }).last().click();
  await expect(page.getByRole("heading", { name: `Shampouineuse ${stamp}` })).toBeVisible();

  // « J'ai le même » on Léa's grinder: mine now, her safety note with it.
  await page.goto(`/pretotheque/meuleuse-${stamp}`);
  await page.getByRole("button", { name: "J'ai le même" }).click();
  await expect(page.getByRole("heading", { name: `Meuleuse ${stamp}` })).toBeVisible();
  await expect(page.getByText(/Proposé par e2e/)).toBeVisible();
  await expect(page.getByText("Lunettes conseillées.")).toBeVisible();
  await expect(page.getByRole("button", { name: "J'ai le même" })).toHaveCount(0);
});
