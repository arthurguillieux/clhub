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

/** The scores: counted by tap with a step of one's choice, then by rounds in a table whose totals follow. */
test("scores: a step of 10, then rounds in a table, totals and the one ahead", async ({ page }) => {
  await page.goto("/jeux/points");
  await page.evaluate(() => window.localStorage.removeItem("clhub:jeux:points"));
  await page.reload();
  await page.getByRole("button", { name: "+ Joueur" }).click();
  await page.getByRole("button", { name: "+ Joueur" }).click();
  const names = page.getByLabel("Nom du joueur");
  await names.nth(0).fill("Léa");
  await names.nth(1).fill("Karim");

  await page.getByRole("group", { name: "Valeur d'un tap" }).getByRole("button", { name: "10", exact: true }).click();
  await page.getByRole("button", { name: "Ajouter 10 points" }).first().click();
  await expect(page.getByLabel("Score de Léa")).toHaveText("10");

  // Opening the rounds gives a first line straight away: nothing to find, just write.
  await page.getByRole("button", { name: "Manches", exact: true }).click();
  await expect(page.getByLabel("Manche 1, Léa")).toBeVisible();
  await page.getByLabel("Manche 1, Léa").fill("5");
  await page.getByLabel("Manche 1, Karim").fill("30");
  await expect(page.getByLabel("Total de Léa")).toHaveText("15");
  await expect(page.getByLabel("Total de Karim")).toHaveText(/^30/);
  await expect(page.getByText("En tête")).toHaveCount(1);
  await page.getByRole("button", { name: "+ Nouvelle manche" }).click();
  await expect(page.getByLabel("Manche 2, Léa")).toBeVisible();
  await page.screenshot({ path: "test-results/scores-manches.png", fullPage: true });

  await page.getByRole("button", { name: "Le plus bas" }).click();
  await expect(page.locator("td[aria-label='Total de Léa']")).toHaveClass(/text-primary/);

  // Kept on the phone, on both views.
  await page.reload();
  await page.getByRole("button", { name: "Manches", exact: true }).click();
  await expect(page.getByLabel("Manche 1, Karim")).toHaveValue("30");
  await page.getByRole("button", { name: "Remettre les scores à zéro" }).click();
  await expect(page.getByLabel("Total de Karim")).toHaveText("0");
});
