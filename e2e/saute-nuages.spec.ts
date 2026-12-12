import { test, expect } from "@playwright/test";

/** On a computer: the mouse resting over the screen neither starts the game nor takes the hopper from the arrow keys. */
test("saute-nuages: the arrow keys steer even with the mouse over the screen", async ({ page }) => {
  await page.goto("/jeux/arcade/saute-nuages");
  const screen = page.getByLabel("Écran du saute-nuages");
  await expect(screen).toBeVisible({ timeout: 30_000 });
  const box = (await screen.boundingBox())!;
  const thumb = page.locator('[role="slider"] > div').last();
  const pos = async () => parseFloat(await thumb.evaluate((e) => (e as HTMLElement).style.left));

  await page.mouse.move(box.x + 8, box.y + box.height / 2); // resting at the far left, over the screen
  await page.waitForTimeout(600);
  expect(Math.abs((await pos()) - 50)).toBeLessThan(2); // hovering alone does not start the game

  await page.keyboard.down("ArrowRight");
  const seen: number[] = [];
  for (let i = 0; i < 6; i++) {
    await page.mouse.move(box.x + 8 + (i % 2), box.y + box.height / 2); // the mouse jitters
    await page.waitForTimeout(120);
    seen.push(await pos());
  }
  await page.keyboard.up("ArrowRight");
  // Steered right (it can wrap round the edge): it moved a lot, and never toward the mouse's side.
  expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(20);
});
