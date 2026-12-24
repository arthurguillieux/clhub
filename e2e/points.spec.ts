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

  await page.getByRole("button", { name: "📒 Enregistrer le score" }).click();
  await expect(page.getByRole("dialog", { name: "Enregistrer la partie" })).toBeVisible();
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

/** The scores: counted by tap, « Nouvelle manche » writes them down and starts again, then the totals go into the book in a small window. */
test("scores: a new round writes the scores down, the totals are saved from a small window", async ({ page }) => {
  await page.goto("/jeux/points");
  await page.evaluate(() => window.localStorage.removeItem("clhub:jeux:points"));
  await page.reload();
  await page.getByRole("button", { name: "+ Joueur" }).click();
  await page.getByRole("button", { name: "+ Joueur" }).click();
  const names = page.getByLabel("Nom du joueur");
  await names.nth(0).fill("Léa");
  await names.nth(1).fill("Karim");

  // Nothing to write down yet.
  await expect(page.getByRole("button", { name: "Nouvelle manche" })).toBeDisabled();
  await page.getByRole("group", { name: "Valeur d'un tap" }).getByRole("button", { name: "10", exact: true }).click();
  const plus = page.getByRole("button", { name: "Ajouter 10 points" });
  await plus.nth(0).click();
  await plus.nth(1).click();
  await plus.nth(1).click();
  await plus.nth(1).click();
  await expect(page.getByLabel("Score de Léa")).toHaveValue("10");
  await expect(page.getByLabel("Score de Karim")).toHaveValue("30");

  // The score can also be typed: tap it, write the number (negative too), Enter.
  const karim = page.getByLabel("Score de Karim");
  await karim.click();
  await page.keyboard.type("-15");
  await page.keyboard.press("Enter");
  await expect(karim).toHaveValue("-15");
  await karim.click();
  await page.keyboard.type("30");
  await page.keyboard.press("Enter");
  await expect(karim).toHaveValue("30");

  // First round: written down in the small table, the counters start again.
  await page.getByRole("button", { name: "Nouvelle manche" }).click();
  await expect(page.getByLabel("Score de Léa")).toHaveValue("0");
  await expect(page.getByLabel("Manche 1, Léa")).toHaveText("10");
  await expect(page.getByLabel("Manche 1, Karim")).toHaveText("30");
  await expect(page.getByRole("button", { name: "Nouvelle manche" })).toBeDisabled();

  // Second round, then the totals: one round only was a single « score », now they are « les scores ».
  await plus.nth(0).click();
  await plus.nth(0).click();
  await page.getByRole("button", { name: "Nouvelle manche" }).click();
  await expect(page.getByLabel("Total de Léa")).toHaveText("30");
  await expect(page.getByLabel("Total de Karim")).toHaveText("30");
  await plus.nth(1).click(); // the round in progress counts in the total too
  await expect(page.getByLabel("Total de Karim")).toHaveText("40");
  await page.screenshot({ path: "test-results/scores-manches.png", fullPage: true });

  // A round can be taken back onto the counters.
  await page.getByRole("button", { name: "Reprendre la dernière manche" }).click();
  await expect(page.getByLabel("Score de Léa")).toHaveValue("20");
  await expect(page.getByLabel("Score de Karim")).toHaveValue("10");
  await expect(page.getByLabel("Manche 2, Léa")).toHaveCount(0);

  // Kept on the phone.
  await page.reload();
  await expect(page.getByLabel("Score de Léa")).toHaveValue("20");
  await expect(page.getByLabel("Manche 1, Karim")).toHaveText("30");

  // Saved from a small window; nothing is saved without a game.
  await page.getByRole("button", { name: "📒 Enregistrer les scores" }).click();
  const win = page.getByRole("dialog", { name: "Enregistrer la partie" });
  await expect(win.getByRole("button", { name: "Choisis un jeu" })).toBeDisabled();
  await page.screenshot({ path: "test-results/scores-fenetre.png" });
  const game = `Skyjo e2e ${Date.now()}`;
  await win.getByLabel("Le jeu").or(win.getByLabel("Ou un autre jeu")).fill(game);
  await win.getByRole("button", { name: `Enregistrer dans ${game}` }).click();
  await expect(page.getByText(`Partie enregistrée dans ${game} ✓`)).toBeVisible();
  await page.getByRole("button", { name: "Nouvelle partie (scores à zéro)" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Manche 1, Karim")).toHaveCount(0);
  await expect(page.getByLabel("Score de Léa")).toHaveValue("0");

  // Clean up the book.
  await page.goto("/jeux/points/carnet");
  await page.getByRole("link", { name: new RegExp(game) }).click();
  await page.getByRole("button", { name: "Retirer cette partie" }).click();
  await page.getByRole("button", { name: "Retirer la partie" }).click();
});

/** Five players on a phone: every one of them, and the two buttons, are on the screen with no scrolling. */
test("scores: five players fit on a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto("/jeux/points");
  await page.evaluate(() => window.localStorage.removeItem("clhub:jeux:points"));
  await page.reload();
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "+ Joueur" }).click();
  const plus = page.getByRole("button", { name: "Ajouter un point" });
  await expect(plus).toHaveCount(5);
  await plus.nth(4).click();
  for (let i = 0; i < 5; i++) {
    await expect(plus.nth(i)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Retirer un point" }).nth(i)).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole("button", { name: "Nouvelle manche" })).toBeInViewport({ ratio: 1 });
  // Not hidden behind the bar at the bottom of the screen either: what is under the bottom edge of each is the button itself.
  for (const el of [page.getByRole("button", { name: "Nouvelle manche" }), plus.nth(4), page.getByRole("button", { name: "📒 Enregistrer le score" })]) {
    const hidden = await el.evaluate((b) => {
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height - 3);
      return !b.contains(top);
    });
    expect(hidden).toBe(false);
  }
  await page.screenshot({ path: "test-results/scores-cinq.png" });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole("button", { name: "Nouvelle manche" }).click();
  await expect(page.getByLabel("Manche 1, Joueur 5")).toHaveText("1");
});
