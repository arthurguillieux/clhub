import { test, expect } from "@playwright/test";

/** L'arène du Clhub: the games played together live there, one step from « Jouer ». */
test("L'arène: Loups-garous, Killer and the quiz are in it, and lead back to it", async ({ page }) => {
  await page.goto("/jouer");
  await page.getByRole("link", { name: /L'arène du Clhub/ }).click();
  await expect(page.getByRole("heading", { name: "L’arène du Clhub" })).toBeVisible();
  for (const name of [/Loups-garous/, /Killer/, /Quiz et buzzer/]) await expect(page.getByRole("link", { name })).toBeVisible();
  // those games are no longer listed on « Jouer » itself
  await page.goto("/jouer");
  await expect(page.getByRole("link", { name: /^Killer/ })).toHaveCount(0);
  await page.goto("/jeux/arene");
  await page.getByRole("link", { name: /Killer/ }).click();
  await expect(page).toHaveURL(/\/jeux\/killer/);
  await page.getByRole("link", { name: "← L’arène" }).click();
  await expect(page).toHaveURL(/\/jeux\/arene/);
});
