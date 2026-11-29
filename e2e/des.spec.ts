import { test, expect } from "@playwright/test";

/** The dice tray: a throw of two d6 ends with two results and their total; a d100 reads between 1 and 100. */
test("dés: the dice roll in the tray, land, and give their result", async ({ page }) => {
  await page.goto("/jeux/des");
  const tray = page.getByRole("img", { name: "Le bac à dés" });
  await expect(tray).toBeVisible();

  await page.getByRole("button", { name: "🎲 Lancer" }).click();
  await expect(page.getByRole("button", { name: "Les dés roulent…" })).toBeVisible();
  const result = page.getByRole("img", { name: /^Résultat : \d, \d$/ });
  await expect(result).toBeVisible({ timeout: 10_000 });
  const [a, b] = ((await result.getAttribute("aria-label")) ?? "").replace("Résultat : ", "").split(", ").map(Number);
  for (const v of [a!, b!]) {
    expect(v).toBeGreaterThanOrEqual(1);
    expect(v).toBeLessThanOrEqual(6);
  }
  await expect(page.getByText(`Total : ${a! + b!}`)).toBeVisible();

  // The d100: a tens die and a units die per roll, at most four rolls.
  await page.getByRole("button", { name: "d100", exact: true }).click();
  await page.getByRole("button", { name: "Plus de dés" }).click();
  await page.getByRole("button", { name: "Plus de dés" }).click();
  await expect(page.getByRole("button", { name: "Plus de dés" })).toBeDisabled();
  await page.getByRole("button", { name: "Moins de dés" }).click();
  await page.getByRole("button", { name: "Moins de dés" }).click();
  await page.getByRole("button", { name: "Moins de dés" }).click();
  await page.getByRole("button", { name: "Lancer les dés" }).click();
  const one = page.getByRole("img", { name: /^Résultat : \d+$/ });
  await expect(one).toBeVisible({ timeout: 10_000 });
  const v = Number(((await one.getAttribute("aria-label")) ?? "").replace("Résultat : ", ""));
  expect(v).toBeGreaterThanOrEqual(1);
  expect(v).toBeLessThanOrEqual(100);
});
