import { test, expect } from "@playwright/test";

/**
 * Les recos: a fiche typed by hand on a shelf, a comment, the library's shelf and search, the same
 * work recommended twice becoming one, and the reco taken back.
 */
test("recos: recommend, comment, find it on its shelf, no twin, take it back", async ({ page }) => {
  const title = `Les Aventuriers e2e ${Date.now()}`;

  await page.goto("/recos/nouvelle");
  await page.getByText("Jeux de société", { exact: true }).click();
  await page.getByLabel("Le titre").fill(title);
  await page.getByLabel("Auteurs").fill("Alan R. Moon");
  await page.getByLabel("Année").fill("2004");
  await page.getByLabel("Pourquoi tu le recommandes ?").fill("Simple à expliquer, parfait en famille.");
  await page.getByRole("button", { name: "Ajouter à la bibliothèque" }).click();

  await expect(page).toHaveURL(/\/recos\/[0-9a-f-]{36}$/);
  const url = page.url();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Simple à expliquer, parfait en famille.")).toBeVisible();

  await page.getByPlaceholder("Tu l'as vu, lu, écouté, joué ? Dis-le…").fill("La version Europe est encore mieux.");
  await page.getByRole("button", { name: "Commenter" }).click();
  await expect(page.getByText("La version Europe est encore mieux.")).toBeVisible();

  // In one's top 3 of the shelf, said on the fiche.
  await page.getByRole("button", { name: "Mettre dans mon top 3 Jeux de société" }).click();
  await expect(page.getByRole("button", { name: "Dans mon top 3 Jeux de société" })).toBeVisible();
  await expect(page.getByText(/Dans le top 3 de toi/)).toBeVisible();

  // The library: its shelf, then the search inside it.
  await page.goto("/recos");
  await page.getByRole("button", { name: /Jeux de société/ }).click();
  await page.getByPlaceholder("Chercher dans Jeux de société…").fill("aventuriers moon");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
  await page.getByPlaceholder("Chercher dans Jeux de société…").fill("zzz introuvable");
  await expect(page.getByText(/^Rien dans Jeux de société/)).toBeVisible();
  await page.getByRole("button", { name: /^Tout/ }).click();
  await page.getByPlaceholder("Chercher dans toutes les recos…").fill(title);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // The same work again: no twin, the same fiche.
  await page.goto("/recos/nouvelle?rayon=jeu-societe");
  await page.getByLabel("Le titre").fill(title);
  await page.getByLabel("Auteurs").fill("Alan R. Moon");
  await page.getByRole("button", { name: "Ajouter à la bibliothèque" }).click();
  await expect(page).toHaveURL(url);
  await expect(page.getByText("Tu le recommandais déjà")).toBeVisible();

  // Taken back by its only voice: it leaves the library.
  await page.getByRole("button", { name: "Retirer ma reco" }).click();
  await page.getByRole("button", { name: "Retirer ma reco" }).click();
  await expect(page).toHaveURL(/\/recos$/);
  await page.getByPlaceholder("Chercher dans toutes les recos…").fill(title);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
});
