import { test, expect } from "@playwright/test";

/**
 * La Bibliothèque: a novel added by hand, finished, at home and lent, recommended in the same go;
 * then found on its shelf, its status changed from the fiche, and the reco taken back while the
 * work stays on the shelves.
 */
test("bibliothèque: add, lend, recommend, find it, change where one stands", async ({ page }) => {
  const title = `Le Roman e2e ${Date.now()}`;

  await page.goto("/bibliotheque/ajouter");
  await expect(page.getByRole("button", { name: "Scanner le code-barres" })).toBeVisible();
  await page.getByText("Romans", { exact: true }).click();
  await page.getByLabel("Le titre").fill(title);
  await page.getByLabel("Écrit par").fill("Camille Test");
  await page.getByRole("radio", { name: "4 étoiles" }).click();
  await page.getByLabel("Je l’ai chez moi").check();
  await expect(page.getByLabel(/Je veux bien le prêter/)).toBeChecked();
  await page.getByLabel("Je le recommande").check();
  await page.getByLabel("Pourquoi ? (facultatif)").fill("Court et marquant.");
  await page.getByRole("button", { name: "Ajouter à ma bibliothèque" }).click();

  await expect(page).toHaveURL(/\/recos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lu", pressed: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dans la Prêtothèque ›" })).toBeVisible();
  await expect(page.getByText("Court et marquant.")).toBeVisible();
  const url = page.url();

  // On the shelves: « Finis », with its stars.
  await page.goto("/bibliotheque?vue=lu");
  await page.getByLabel("Chercher dans la bibliothèque").fill(title);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
  await expect(page.getByRole("img", { name: "4 sur 5" }).first()).toBeVisible();

  // The Prêtothèque has it, in « Livres ».
  await page.goto("/pretotheque?category=livres");
  await expect(page.getByText(title).first()).toBeVisible();

  // Back on the fiche: « En cours » after all.
  await page.goto(url);
  await page.getByRole("button", { name: "En cours" }).click();
  await expect(page.getByRole("button", { name: "En cours", pressed: true })).toBeVisible();

  // The reco taken back: the work stays in the Bibliothèque.
  await page.getByRole("button", { name: "Retirer ma reco" }).click();
  await page.getByRole("button", { name: "Retirer ma reco" }).click();
  await expect(page).toHaveURL(/\/recos$/);
  await page.goto("/bibliotheque?vue=en-cours");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
});
