import { test, expect } from "@playwright/test";

/** À l'antenne !: the first hop starts the clock; hopping straight ahead without looking ends the evening. */
test("À l'antenne !: from the first hop to the end of the evening", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/jeux/arcade/antenne");
  await expect(page.getByLabel("Le studio")).toBeVisible();
  await page.waitForTimeout(1500); // hydration
  await page.keyboard.press("ArrowUp");
  await expect(page.getByTestId("antenne-score")).toHaveText("10");
  // The pause offers a fresh start.
  await page.keyboard.press("p");
  await expect(page.getByRole("button", { name: "Reprendre" })).toBeVisible();
  await page.getByRole("button", { name: "Recommencer" }).click();
  await page.getByRole("button", { name: "Oui, recommencer" }).click();
  await expect(page.getByTestId("antenne-score")).toHaveText("0");
  await expect(page.getByText("Touche pour avancer")).toBeVisible();
  await page.keyboard.press("ArrowUp");
  for (let i = 0; i < 60 && !(await page.getByText("Fin des programmes").isVisible()); i++) {
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(250);
  }
  await expect(page.getByText("Fin des programmes")).toBeVisible({ timeout: 100_000 });
  await page.getByRole("button", { name: "Rejouer" }).click();
  await expect(page.getByRole("img", { name: "3 essais sur 3" })).toBeVisible();
});
