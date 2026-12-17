import { test, expect } from "@playwright/test";
import { dailySeed, inverse, moveName, scrambleOf } from "../src/modules/salon/domain/cube";

/** Le salon du Clhub: reached from « Jouer », calm and with no score anywhere. */
test("Le salon: from Jouer to the two games, and no clock nor ranking", async ({ page }) => {
  await page.goto("/jouer");
  await page.getByRole("link", { name: /Le salon du Clhub/ }).click();
  await expect(page.getByRole("heading", { name: "Le salon du Clhub" })).toBeVisible();
  await expect(page.getByRole("link", { name: /La pelote de laine/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Rubik’s Clhub/ })).toBeVisible();
  await expect(page.getByText(/classement/i).first()).toBeVisible(); // « pas de classement »: said, not shown
  // The arcade no longer has the cube.
  await page.goto("/jeux/arcade");
  await expect(page.getByRole("button", { name: "Le Cube", exact: true })).toHaveCount(0);
});

/** Rubik’s Clhub: the tutorial, then the day's shuffle solved by playing it backwards. Nothing is saved. */
test("Rubik’s Clhub: learn, then solve the day's cube at one's own pace", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/jeux/salon/rubik");
  await expect(page.getByLabel("Le cube")).toBeVisible();
  await page.waitForTimeout(1500); // hydration

  await page.getByRole("button", { name: /Apprendre/ }).click();
  await expect(page.getByText("Découvrir le cube")).toBeVisible();
  await page.getByRole("button", { name: "Montre-moi" }).click();
  await expect(page.getByRole("button", { name: "Revoir" })).toBeVisible({ timeout: 10_000 });
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: /Suite/ }).click();
  await expect(page.getByText("Finir", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Le cube du jour" }).click();

  await page.getByRole("button", { name: "Mélanger le cube" }).click();
  await expect(page.getByRole("group", { name: "Quarts de tour" })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(400);
  for (const m of inverse(scrambleOf(dailySeed(new Date())))) {
    const key = moveName(m)[0]!.toLowerCase();
    await page.keyboard.press(m.turns < 0 ? `Shift+${key}` : key);
    await page.waitForTimeout(40);
  }
  await expect(page.getByText("Résolu, bravo")).toBeVisible({ timeout: 30_000 });
  // no clock, no score
  await expect(page.getByTestId("cube-time")).toHaveCount(0);
  await expect(page.getByText(/Score enregistré|RECORD/)).toHaveCount(0);
  await page.getByRole("button", { name: "Remélanger" }).click();
  await expect(page.getByText("Résolu, bravo")).toBeHidden();
});

/** La pelote de laine: a blocked thread trembles and stays, a free one leaves, and the board ends up empty. */
test("La pelote de laine: pull every free thread until none is left", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/jeux/salon/pelote");
  await page.waitForTimeout(1200); // hydration
  const left = page.getByTestId("pelote-left");
  const total = Number(await left.textContent());
  expect(total).toBeGreaterThanOrEqual(5);

  // A blocked thread does not leave.
  const blocked = page.locator('[data-thread][data-free="false"]').first();
  await expect(blocked).toBeVisible();
  await blocked.dispatchEvent("click");
  await expect(left).toHaveText(String(total));

  // Undo needs something to undo; the hint lights a free thread.
  await page.getByRole("button", { name: "Un indice" }).click();

  // Pull free threads one after the other until the board is empty.
  for (let i = 0; i < total; i++) {
    const free = page.locator('[data-thread][data-free="true"]').first();
    await expect(free).toBeVisible();
    await free.dispatchEvent("click");
    await expect(left).toHaveText(String(total - i - 1), { timeout: 5_000 });
    await page.waitForTimeout(60);
  }
  await expect(page.getByText("Pelote dénouée")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Pelote suivante" }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 2");
  // the progress is kept on this device
  await page.reload();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 2");
});

/** A pelote that is untangled stays untangled, and the way to the first one not done is a single button. */
test("La pelote de laine: a done pelote stays done, and one button goes to the next one to do", async ({ page }) => {
  const fortyDone = JSON.stringify({ cur: 1, done: Array.from({ length: 40 }, (_, i) => i + 1), runs: {} });
  await page.addInitScript((v) => {
    if (!localStorage.getItem("salon-pelote-v2")) localStorage.setItem("salon-pelote-v2", v);
  }, fortyDone);
  await page.goto("/jeux/salon/pelote");
  // pelote 1 is done: it shows as untangled, not as a new game
  await expect(page.getByText("Pelote dénouée")).toBeVisible();
  // go to another pelote and come back: it is still untangled
  await page.getByRole("button", { name: "Aller à la pelote d’après" }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 2");
  await page.getByRole("button", { name: "Aller à la pelote d’avant" }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 1");
  await expect(page.getByText("Pelote dénouée")).toBeVisible();
  // straight to the first one not done
  await page.getByRole("button", { name: "Choisir une pelote" }).click();
  await page.getByRole("button", { name: /Aller à la prochaine à faire : la 41/ }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 41");
  await expect(page.getByText("Pelote dénouée")).toHaveCount(0);
  // redoing a done pelote starts it again, and it is no longer done
  await page.getByRole("button", { name: "Choisir une pelote" }).click();
  await page.getByRole("button", { name: "Pelote 1, dénouée" }).click();
  await page.getByRole("button", { name: "La refaire" }).click();
  await expect(page.getByText("Pelote dénouée")).toHaveCount(0);
  await expect(page.getByTestId("pelote-left")).not.toHaveText("0");
  await page.getByRole("button", { name: "Choisir une pelote" }).click();
  await expect(page.getByRole("button", { name: /Aller à la prochaine à faire : la 1$/ })).toBeVisible();
});

/** "Tout voir" gives the whole pelote back after a zoom: it fits the visible area, in width and in height. */
test("La pelote de laine: « Tout voir » fits the whole pelote after a zoom", async ({ page }) => {
  await page.goto("/jeux/salon/pelote");
  const area = page.getByTestId("pelote-view");
  const board = area.locator("svg");
  const size = async () => (await board.boundingBox())!;
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Zoomer", exact: true }).click();
  const zoomed = await size();
  await page.getByRole("button", { name: "Tout voir" }).click();
  await expect.poll(async () => (await size()).width).toBeLessThan(zoomed.width);
  const fitted = await size();
  const visible = (await area.boundingBox())!;
  expect(fitted.width).toBeLessThanOrEqual(visible.width);
  expect(fitted.height).toBeLessThanOrEqual(visible.height);
});
