import { test, expect } from "@playwright/test";

/** The point counter's score book: a game saved into a new game of the book, found there, then removed. */
test("points: a game saved in the score book, found there, then removed", async ({ page }) => {
  await page.goto("/jeux/points");
  await page.evaluate(() => window.localStorage.removeItem("clhub:jeux:points"));
  await page.reload();
  await page.getByRole("button", { name: "+ Joueur" }).click();
  await page.getByRole("button", { name: "+ Joueur" }).click();
  const names = page.getByLabel("Nom du joueur");
  await names.nth(0).fill("Léa");
  await names.nth(1).fill("Karim");
  const plus = page.getByRole("button", { name: "Ajouter un point" });
  await plus.nth(0).click();
  await plus.nth(1).click();
  await plus.nth(1).click();

  await page.getByRole("button", { name: "📒 Enregistrer la partie dans…" }).click();
  const game = `Catan e2e ${Date.now()}`;
  await page.getByLabel("Le jeu").or(page.getByLabel("Ou un autre jeu")).fill(game);
  await page.getByRole("button", { name: `Enregistrer dans ${game}` }).click();
  await expect(page.getByText(`Partie enregistrée dans ${game} ✓`)).toBeVisible();
  await page.getByRole("link", { name: `Voir les parties de ${game}` }).click();

  await expect(page.getByRole("heading", { name: game })).toBeVisible();
  const rows = page.locator("ul").filter({ hasText: "Karim" }).getByRole("listitem");
  await expect(rows.nth(0)).toContainText("Karim");
  await expect(rows.nth(0)).toContainText("2");
  await expect(rows.nth(1)).toContainText("Léa");

  await page.getByRole("button", { name: "Retirer cette partie" }).click();
  await page.getByRole("button", { name: "Retirer la partie" }).click();
  await expect(page).toHaveURL(/\/jeux\/points\/carnet$/);
  await expect(page.getByText(game)).toHaveCount(0);
});
