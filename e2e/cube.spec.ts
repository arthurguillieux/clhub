import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { dailySeed, inverse, moveName, scrambleOf } from "../src/modules/arcade/domain/cube";

/** Le Cube: the tutorial, then the day's shuffle solved by playing it backwards, which stops the clock and saves the time. */
test("Le Cube: learn, then solve the day's shuffle against the clock", async ({ page }) => {
  test.setTimeout(120_000);
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  try {
    await page.goto("/jeux/arcade/cube");
    await expect(page.getByLabel("Le cube")).toBeVisible();
    await page.waitForTimeout(1500); // hydration

    // The tutorial: seven steps, each can be watched.
    await page.getByRole("button", { name: /Apprendre/ }).click();
    await expect(page.getByText("Découvrir le cube")).toBeVisible();
    await page.getByRole("button", { name: "Montre-moi" }).click();
    await expect(page.getByRole("button", { name: "Revoir" })).toBeVisible({ timeout: 10_000 });
    for (let i = 0; i < 6; i++) await page.getByRole("button", { name: /Suite/ }).click();
    await expect(page.getByText("Finir", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Au chrono !" })).toBeVisible();
    await page.getByRole("button", { name: "Au chrono !" }).click();

    // The chrono: the shuffle is played, then played backwards with the keyboard.
    await page.getByRole("button", { name: "Mélanger" }).click();
    // the shuffle is over when the clock starts waiting for the first turn (the same words also stand in the how-to)
    await expect(page.locator("p.animate-pulse").filter({ hasText: "premier quart de tour" })).toBeVisible({ timeout: 10_000 });
    const back = inverse(scrambleOf(dailySeed(new Date())));
    for (const m of back) {
      const key = moveName(m)[0]!.toLowerCase();
      await page.keyboard.press(m.turns < 0 ? `Shift+${key}` : key);
      await page.waitForTimeout(40);
    }
    await expect(page.getByText("Résolu !")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Score enregistré|RECORD|N°1/)).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Rejouer" }).click();
    await expect(page.getByText("Résolu !")).toBeHidden();
  } finally {
    await db.query("delete from activity where subject_ref = 'arcade:cube'");
    await db.query("delete from arcade_score where game = 'cube'");
    await db.end();
  }
});
