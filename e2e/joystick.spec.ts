import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test("Ça sent le Pathé: the touch controls can be arrows or a joystick", async ({ page }) => {
  await page.goto("/jeux/arcade/glouton");
  await expect(page.getByRole("group", { name: "Commandes" })).toBeVisible();
  await page.getByRole("button", { name: "Joystick" }).click();
  const stick = page.getByRole("group", { name: /Joystick/ });
  await expect(stick).toBeVisible();
  // The choice sticks after a reload.
  await page.reload();
  await expect(page.getByRole("group", { name: /Joystick/ })).toBeVisible();
  // The thumb lands anywhere, then slides: the game starts.
  const box = (await page.getByRole("group", { name: /Joystick/ }).boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 150);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 150, { steps: 6 });
  await expect(page.getByText("Appuie sur une flèche")).toBeHidden();
  await page.mouse.up();
  // Back to the arrows.
  await page.getByRole("button", { name: "Flèches" }).click();
  await expect(page.getByRole("group", { name: "Commandes" })).toBeVisible();
});
