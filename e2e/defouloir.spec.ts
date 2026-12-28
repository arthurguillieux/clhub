import { expect, test } from "@playwright/test";

const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

test("the old code lets one loose on the page, and gives it back whole", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto("/pretotheque");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const box = page.getByRole("dialog", { name: "Le défouloir" });
  const moved = () => page.evaluate(() => document.getAnimations().filter((a) => a instanceof Animation && !(a instanceof CSSAnimation) && !(a instanceof CSSTransition) && (a.effect as KeyframeEffect).getTiming().fill === "forwards").length);
  const inked = () =>
    page.evaluate(() => {
      const c = document.querySelector("dialog canvas") as HTMLCanvasElement;
      return c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.some((v) => v > 0);
    });
  await expect(async () => {
    for (const k of CODE) await page.keyboard.press(k);
    await expect(box).toBeVisible({ timeout: 5_000 });
  }).toPass({ timeout: 60_000 });
  expect(await inked()).toBe(false);

  const url = page.url();
  const { width, height } = page.viewportSize()!;
  await page.mouse.click(width * 0.3, height * 0.35);
  await page.mouse.click(width * 0.3, height * 0.35);
  await page.getByRole("button", { name: "Bombe" }).click();
  await page.mouse.click(width * 0.55, height * 0.4);
  await page.waitForTimeout(350);
  await page.screenshot({ path: "test-results/defouloir-bombe.png" });
  expect(await inked()).toBe(true);
  expect(await moved()).toBeGreaterThan(0);
  await page.keyboard.press("4");
  await page.mouse.move(width * 0.15, height * 0.7);
  await page.mouse.down();
  await page.mouse.move(width * 0.4, height * 0.75, { steps: 12 });
  await page.mouse.up();
  await page.keyboard.press("2");
  for (const x of [0.7, 0.75, 0.8]) await page.mouse.click(width * x, height * 0.65);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "test-results/defouloir.png" });
  // Nothing underneath was pressed.
  expect(page.url()).toBe(url);

  await page.getByRole("button", { name: "Réparer" }).click();
  expect(await inked()).toBe(false);
  expect(await moved()).toBe(0);
  await page.mouse.click(width * 0.5, height * 0.5);
  await page.getByRole("button", { name: "Quitter" }).click();
  await expect(box).toHaveCount(0);
  expect(await moved()).toBe(0);
  // And the page answers again.
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveCount(1);
  // Its secret achievement hangs with the others.
  await page.goto("/membres");
  await page.getByRole("link", { name: /e2e-member1/ }).first().click();
  await page.waitForURL(/\/membres\/.+/);
  await expect(page.getByText("La RAGE ROOM").first()).toBeAttached();
});
