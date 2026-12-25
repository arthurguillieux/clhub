import { test, expect } from "@playwright/test";
import { waitForLoggedUrl } from "./helpers/log";
import { Client } from "pg";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * A child without an account: created in « Mon foyer », ticked as coming to a potluck, added to a
 * Secret Santa where their parent holds their page, then removed.
 */
test("a child's profile, from the family page to a potluck and a Secret Santa", async ({ page }) => {
  const stamp = Date.now();
  const kid = `Milo ${stamp}`;
  await page.goto("/settings/foyer");
  await page.getByRole("button", { name: "Ajouter un enfant" }).click();
  await page.getByLabel("Son prénom (facultatif)").fill(kid);
  await page.getByLabel("Sa date de naissance (facultatif)").fill("2021-03-02");
  await page.getByLabel("Végétarien").check();
  await page.getByLabel("Allergies et autres précisions (facultatif)").fill("noisettes");
  await page.getByRole("button", { name: "Créer le profil" }).click();
  const row = page.getByRole("listitem").filter({ hasText: kid });
  await expect(row).toContainText("noisettes");

  await page.goto("/repas");
  await page.getByRole("link", { name: "+ Organiser un potluck" }).click();
  await page.getByLabel("Le potluck").fill(`Gratin ${stamp}`);
  await page.getByLabel("Le jour").fill(new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Créer le potluck" }).click();
  await expect(page).toHaveURL(/\/repas\/[0-9a-f-]{36}$/);
  await page.getByLabel(`${kid} vient`).check();
  await expect(page.getByRole("listitem").filter({ hasText: kid })).toContainText("noisettes");
  await page.reload();
  await expect(page.getByLabel(`${kid} vient`)).toBeChecked();

  await page.goto("/jeux/santa");
  await page.getByLabel("Nom du Secret Santa").fill(`Noël des petits ${stamp}`);
  await page.getByRole("button", { name: "Organiser un Secret Santa" }).click();
  await expect(page).toHaveURL(/\/santa\/[A-Z0-9]{6}\/panneau$/);
  await page.getByLabel("Enfant du club à ajouter").selectOption({ label: kid });
  await page.getByRole("button", { name: "Ajouter l'enfant" }).click();
  await expect(page.getByText("Enfant du club, ses parents tiennent sa page")).toBeVisible();
  for (const name of ["Alice", "Bob", "Dan"]) {
    await page.getByLabel("Prénom de l'invité").fill(name);
    await page.getByLabel("Adresse mail de l'invité").fill(`${name.toLowerCase()}-${stamp}@example.com`);
    await page.getByRole("button", { name: "Ajouter", exact: true }).last().click();
    await expect(page.getByText(`${name.toLowerCase()}-${stamp}@example.com`)).toBeVisible();
  }
  await page.getByRole("button", { name: /Lancer le tirage/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Tirer au sort et envoyer les mails" }).click();
  await expect(page.getByText("Tirage effectué")).toBeVisible();

  // The mail reached the parent, and the page is in their list.
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const email = (await db.query(`select u.email from "user" u join member m on m.user_id = u.id join child_parent p on p.member_id = m.id join child c on c.id = p.child_id where c.name = $1`, [kid])).rows[0].email as string;
  await waitForLoggedUrl(`Secret Santa link for ${email}:`);
  await page.goto("/jeux/santa");
  await expect(page.getByText(`pour ${kid}`)).toBeVisible();
  await page.getByRole("link", { name: "Voir sa page" }).first().click();
  await expect(page.getByRole("heading", { name: `Pour ${kid}` })).toBeVisible();
  await page.getByRole("button", { name: "🎁 Ouvrir son cadeau" }).click();
  await expect(page.getByText(`${kid} offre son cadeau à`)).toBeVisible();
  await page.getByLabel("Sa lettre au Père Noël").fill("Un camion rouge.");
  await page.getByRole("button", { name: "Envoyer sa lettre" }).click();
  await expect(page.getByText("Bien reçue au pôle Nord")).toBeVisible();

  // The draw is running: the profile stays. Once the Secret Santa is gone, it can go.
  await page.goto("/settings/foyer");
  await row.getByRole("button", { name: "Supprimer" }).click();
  await row.getByRole("button", { name: "Supprimer le profil" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "attends qu'il soit terminé" })).toBeVisible();
  await db.query("delete from santa_event where title = $1", [`Noël des petits ${stamp}`]);
  await row.getByRole("button", { name: "Supprimer" }).click();
  await row.getByRole("button", { name: "Supprimer le profil" }).click();
  await expect(row).toHaveCount(0);
  await db.query("delete from menu_event where title = $1", [`Gratin ${stamp}`]);
  await db.end();
});
