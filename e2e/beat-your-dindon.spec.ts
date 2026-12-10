import { test, expect } from "@playwright/test";

/** Beat Your Dindon: it waits for the first turn, drives, and ends sooner or later (a van or an empty battery). */
test("Beat Your Dindon: from the first turn to the end screen", async ({ page }) => {
  await page.goto("/jeux/arcade/beat-your-dindon");
  await expect(page.getByLabel("La route du dindon")).toBeVisible();
  await expect(page.getByText("Glisse à gauche ou à droite pour démarrer")).toBeVisible();
  await page.waitForTimeout(1500); // hydration
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("Glisse à gauche ou à droite pour démarrer")).toHaveCount(0);
  // Left alone in one lane, he is caught or runs out of battery within half a minute or so.
  await expect(page.getByRole("button", { name: "Rejouer" })).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Rejouer" }).click();
  await expect(page.getByText("Glisse à gauche ou à droite pour démarrer")).toBeVisible();
});
