import { test, expect } from "@playwright/test";

/** Shoot'Em Up !: the title card, the film, and a wedding left unphotographed until the album. */
test("Shoot'Em Up: from the title card to the album", async ({ page }) => {
  await page.goto("/jeux/arcade/shoot");
  const garden = page.getByLabel("Le jardin de la noce");
  await expect(garden).toBeVisible();
  await expect(page.getByText("Les invités, toujours. Les serveurs, jamais.")).toBeVisible();
  await page.waitForTimeout(1500); // hydration
  await page.getByRole("button", { name: "Jouer" }).click();

  // A picture of the sky uses one frame; reloading brings the film back.
  const box = (await garden.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 40);
  await expect(page.getByRole("button", { name: "35 vues · Recharger" })).toBeVisible();
  await page.getByRole("button", { name: "35 vues · Recharger" }).click();
  await expect(page.getByRole("button", { name: "36 vues · Recharger" })).toBeVisible({ timeout: 5000 });

  // Nobody photographed: three guests leave, the wedding is over.
  await expect(page.getByText("L’album de la noce")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("img", { name: "0 alliances sur 3" })).toBeVisible();
  await page.getByRole("button", { name: "Rejouer" }).click();
  await expect(page.getByRole("img", { name: "3 alliances sur 3" })).toBeVisible();
});
