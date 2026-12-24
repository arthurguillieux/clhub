import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 780 }, hasTouch: true });

/** The damage counter: one in the middle, a second one turned upside down for the other player, tens up to 990. */
test("degats: one counter, then two facing each other, in tens from 0 to 990", async ({ page }) => {
  await page.goto("/jouer");
  // Third tool of « Pour une soirée », on the same line as the points and the dice.
  const tiles = page.getByRole("region", { name: "Pour une soirée" }).getByRole("link");
  await expect(tiles).toHaveCount(3);
  await tiles.first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/degats-jouer.png", fullPage: true });
  await tiles.filter({ hasText: "Dégâts" }).click();
  await expect(page).toHaveURL(/\/jeux\/degats$/);
  await page.evaluate(() => window.localStorage.removeItem("clhub:jeux:degats"));
  await page.reload();

  // One counter: alone, in the middle.
  await expect(page.getByRole("status", { name: "Dégâts" })).toHaveText(/^0/);
  const plus = page.getByRole("button", { name: "Ajouter 10 dégâts", exact: true });
  const minus = page.getByRole("button", { name: "Retirer 10 dégâts", exact: true });
  await expect(minus).toBeDisabled();
  await plus.click();
  await plus.click();
  await plus.click();
  await expect(page.getByRole("status", { name: "Dégâts" })).toHaveText(/^30/);
  await minus.click();
  await expect(page.getByRole("status", { name: "Dégâts" })).toHaveText(/^20/);
  await page.screenshot({ path: "test-results/degats-seul.png" });

  // A second counter: the other player's, upside down at the top; yours stays at the bottom.
  await page.getByRole("button", { name: "＋ Ajouter l'adversaire" }).click();
  const mine = page.getByRole("region", { name: "Compteur Toi" });
  const theirs = page.getByRole("region", { name: "Compteur Adversaire" });
  await expect(mine.getByRole("status")).toHaveText(/^20/);
  await expect(theirs.getByRole("status")).toHaveText(/^0/);
  const top = (await theirs.boundingBox())!;
  const bottom = (await mine.boundingBox())!;
  expect(top.y).toBeLessThan(bottom.y);
  expect(await theirs.evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
  expect(await mine.evaluate((el) => getComputedStyle(el).transform)).toBe("none");

  await theirs.getByRole("button", { name: "Ajouter 10 dégâts à l'adversaire" }).click();
  await theirs.getByRole("button", { name: "Ajouter 10 dégâts à l'adversaire" }).click();
  await mine.getByRole("button", { name: "Ajouter 10 dégâts à toi" }).click();
  await expect(theirs.getByRole("status")).toHaveText(/^20/);
  await expect(mine.getByRole("status")).toHaveText(/^30/);
  // Each counter's background, one of six: green for the one across the board, black for yours.
  const backdrop = (el: ReturnType<typeof page.locator>) => el.evaluate((n) => getComputedStyle(n).backgroundImage);
  await theirs.getByRole("button", { name: "Choisir la couleur du compteur de l'adversaire" }).click();
  await expect(theirs.getByRole("group", { name: "Couleur de fond" }).getByRole("button")).toHaveCount(6);
  await theirs.getByRole("button", { name: "Vert", exact: true }).click();
  await mine.getByRole("button", { name: "Choisir la couleur de ton compteur" }).click();
  await mine.getByRole("button", { name: "Noir", exact: true }).click();
  await expect(theirs.getByRole("group", { name: "Couleur de fond" })).toHaveCount(0);
  expect(await backdrop(theirs)).toContain("rgb(47, 174, 95)");
  expect(await backdrop(mine)).toContain("rgb(58, 63, 82)");
  await page.screenshot({ path: "test-results/degats-deux.png" });

  // Kept on the phone, and one counter back.
  await page.reload();
  await expect(page.getByRole("region", { name: "Compteur Adversaire" }).getByRole("status")).toHaveText(/^20/);
  expect(await backdrop(page.getByRole("region", { name: "Compteur Toi" }))).toContain("rgb(58, 63, 82)");
  await mine.getByRole("button", { name: "Remettre à 0 les dégâts à toi" }).click();
  await expect(mine.getByRole("status")).toHaveText(/^0/);
  await page.getByRole("button", { name: "Un seul compteur" }).click();
  await expect(page.getByRole("region", { name: "Compteur de dégâts" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Compteur Adversaire" })).toHaveCount(0);

  // 990 is the ceiling: a finger held on + gets there and stops.
  await page.evaluate(() => window.localStorage.setItem("clhub:jeux:degats", JSON.stringify({ mine: 980, theirs: null })));
  await page.reload();
  await page.getByRole("button", { name: "Ajouter 10 dégâts", exact: true }).click();
  await expect(page.getByRole("status", { name: "Dégâts" })).toHaveText(/^990/);
  await expect(page.getByRole("button", { name: "Ajouter 10 dégâts", exact: true })).toBeDisabled();
});

/** The bench: a creature that retreats goes there with its damage, and comes back up with it. */
test("degats: retreat to the bench with the damage, and bring it back", async ({ page }) => {
  await page.goto("/jeux/degats");
  await page.evaluate(() => window.localStorage.setItem("clhub:jeux:degats", JSON.stringify({ mine: 70, theirs: null })));
  await page.reload();
  const status = page.getByRole("status", { name: "Dégâts" });
  await expect(status).toHaveText(/^70/);

  await page.getByRole("button", { name: "Mettre sur le banc, avec ses dégâts" }).click();
  await expect(status).toHaveText(/^0/); // a fresh one steps up
  await expect(page.getByRole("button", { name: "Banc, place 1 : 70 dégâts" })).toBeVisible();

  // The fresh one is hit, then retreats too: two on the bench.
  await page.getByRole("button", { name: "Ajouter 10 dégâts", exact: true }).click();
  await page.getByRole("button", { name: "Mettre sur le banc, avec ses dégâts" }).click();
  await expect(page.getByRole("button", { name: "Banc, place 2 : 10 dégâts" })).toBeVisible();
  await page.screenshot({ path: "test-results/degats-banc.png" });

  // The first one waits on the bench and is hit there (+10), then comes up with 80; the active one takes its place.
  await page.getByRole("button", { name: "Banc, place 1 : 70 dégâts" }).click();
  await page.getByRole("button", { name: "Ajouter 10 dégâts à la place 1 du banc" }).click();
  await page.getByRole("button", { name: /^Le faire monter/ }).click();
  await expect(status).toHaveText(/^80/);
  await expect(page.getByRole("button", { name: "Banc, place 1 : 0 dégâts" })).toBeVisible();

  // Kept on the phone; a creature leaves the bench.
  await page.reload();
  await expect(status).toHaveText(/^80/);
  await page.getByRole("button", { name: "Banc, place 2 : 10 dégâts" }).click();
  await page.getByRole("button", { name: "Retirer du banc" }).click();
  await expect(page.getByRole("button", { name: /^Banc, place 2/ })).toHaveCount(0);
});
