import { test, expect, type Page } from "@playwright/test";

async function give(page: Page, title: string, category: string, price: string | null) {
  await page.goto("/dons/new");
  await page.getByLabel("Quoi *").fill(title);
  await page.getByLabel("Catégorie *").selectOption({ label: category });
  if (price) {
    await page.getByLabel("C'est un don (gratuit)").uncheck();
    await page.getByLabel("Prix").fill(price);
  } else {
    await page.getByLabel("C'est un don (gratuit)").check();
  }
  await page.getByRole("button", { name: "Publier l'annonce" }).click();
  await expect(page).toHaveURL(/\/dons\/[0-9a-f-]{36}$/);
}

/** The Cabanes à dons look like the Prêtothèque: categories as tiles, a search, « Gratuit seulement ». */
test("cabanes à dons: tiles, search, free only", async ({ page }) => {
  const stamp = Date.now();
  await give(page, `Pull rayé e2e ${stamp}`, "Vêtements", null);
  await give(page, `Perceuse e2e ${stamp}`, "Bricolage", "15 €");

  await page.goto("/dons");
  const tiles = page.getByRole("group", { name: "Les rayons" });
  await expect(tiles.getByRole("button", { name: /Vêtements/ })).toBeVisible();
  await page.getByPlaceholder("Chercher un objet…").fill(`e2e ${stamp}`);
  await expect(page.getByRole("link", { name: new RegExp(`Pull rayé e2e ${stamp}`) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`Perceuse e2e ${stamp}`) })).toContainText("15 €");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/dons-1.png`, fullPage: true });

  await page.getByRole("button", { name: "Gratuit seulement" }).click();
  await expect(page.getByRole("link", { name: new RegExp(`Perceuse e2e ${stamp}`) })).toBeHidden();
  await expect(page.getByRole("link", { name: new RegExp(`Pull rayé e2e ${stamp}`) })).toBeVisible();

  await page.getByRole("button", { name: "Gratuit seulement" }).click();
  await tiles.getByRole("button", { name: /Bricolage/ }).click();
  await expect(page).toHaveURL(/category=/);
  await expect(page.getByRole("link", { name: new RegExp(`Pull rayé e2e ${stamp}`) })).toBeHidden();
  await expect(page.getByRole("link", { name: new RegExp(`Perceuse e2e ${stamp}`) })).toBeVisible();
});
