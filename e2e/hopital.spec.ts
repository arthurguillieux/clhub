import { test, expect } from "@playwright/test";

/** Une journée à l'hôpital: the shift starts on its button, and ends if nobody is looked after. */
test("Une journée à l'hôpital: from the start of the shift to the handover", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/jeux/arcade/hopital");
  await expect(page.getByLabel("Le service")).toBeVisible();
  await page.waitForTimeout(1500); // hydration
  await page.getByRole("button", { name: "Commencer la journée" }).click();
  await expect(page.getByRole("img", { name: "3 patiences sur 3" })).toBeVisible();
  await expect(page.getByText("Relève !")).toBeVisible({ timeout: 70_000 });
  await page.getByRole("button", { name: "Rejouer" }).click();
  await expect(page.getByRole("img", { name: "3 patiences sur 3" })).toBeVisible();
});
