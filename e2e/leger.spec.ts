import { test, expect } from "@playwright/test";

/** The lighter pages: the « + » of a module goes straight to adding, and nothing spills off a phone. */
test("pole pages, recos and Prêtothèque on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const url of ["/partager", "/se-retrouver", "/jouer", "/celebrer", "/recos", "/pretotheque"]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(360);
  }
  await page.goto("/partager");
  await page.getByRole("link", { name: "Ajouter un objet" }).click();
  await expect(page).toHaveURL(/\/pretotheque\/new$/);
  await page.goto("/se-retrouver");
  await page.getByRole("link", { name: "Organiser un potluck" }).click();
  await expect(page).toHaveURL(/\/repas\/nouveau$/);
});
