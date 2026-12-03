import { test, expect } from "@playwright/test";

/** Month to month: large buttons, the page stays where it is, and a sideways swipe works too. */
test("agenda: month to month without jumping", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/agenda?month=2027-03-01");
  await expect(page.getByText("mars 2027")).toBeVisible();
  await page.getByRole("button", { name: "Mois suivant" }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 120));
  const before = await page.evaluate(() => window.scrollY);
  // Never the grey « Chargement » page in between.
  await page.evaluate(() => {
    const w = window as unknown as { sawLoading: boolean };
    w.sawLoading = false;
    new MutationObserver(() => {
      if (document.querySelector('[aria-label="Chargement de la page"]')) w.sawLoading = true;
    }).observe(document.body, { childList: true, subtree: true });
  });

  await page.getByRole("button", { name: "Mois suivant" }).click();
  await expect(page.getByText("avril 2027")).toBeVisible();
  await expect(page).toHaveURL(/month=2027-04-01/);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(40);
  expect(await page.evaluate(() => (window as unknown as { sawLoading: boolean }).sawLoading)).toBe(false);

  await page.getByRole("button", { name: "Mois précédent" }).click();
  await expect(page.getByText("mars 2027")).toBeVisible();

  // A swipe to the left across the calendar: the next month.
  const grid = page.getByRole("link", { name: /^15\b/ }).first();
  const box = (await grid.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.evaluate(
    ({ y }) => {
      const el = document.elementFromPoint(200, y)!;
      const touch = (x: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
      el.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [touch(300)], changedTouches: [touch(300)] }));
      el.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [touch(120)] }));
    },
    { y },
  );
  await expect(page.getByText("avril 2027")).toBeVisible();
});
