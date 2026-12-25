import { test, expect } from "@playwright/test";
import { Client } from "pg";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/** Month to month: large buttons, the page stays where it is, and a sideways swipe works too. */
test("agenda: month to month without jumping", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/agenda?month=2027-03-01");
  const month = (name: string) => page.getByRole("heading", { name });
  await expect(month("mars 2027")).toBeVisible();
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

  await expect(async () => {
    if (!(await month("avril 2027").isVisible())) await page.getByRole("button", { name: "Mois suivant" }).click();
    await expect(month("avril 2027")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page).toHaveURL(/month=2027-04-01/);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(40);

  // Past the months the page came with: fetched on the way, never an endless wait.
  await page.getByRole("button", { name: "Mois suivant" }).click();
  await page.getByRole("button", { name: "Mois suivant" }).click();
  await expect(month("juin 2027")).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { sawLoading: boolean }).sawLoading)).toBe(false);
  await page.getByRole("button", { name: "Mois précédent" }).click();
  await expect(month("mai 2027")).toBeVisible();

  // A swipe to the left across the calendar: the next month.
  const box = (await page.getByRole("button", { name: /^samedi 15 mai/ }).boundingBox())!;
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
  await expect(month("juin 2027")).toBeVisible();
});

/** An event with its hours, in the month then in the week; the club's calendar unticked, and still so on the next visit; then removed. */
test("agenda: an event at its hour, calendars to tick, month and week", async ({ page }) => {
  const title = `Raclette ${Date.now()}`;
  await page.goto("/agenda/new?jour=2027-09-11");
  await page.getByLabel("Quoi *").fill(title);
  await expect(page.getByLabel("Quand *")).toHaveValue("2027-09-11");
  await page.getByLabel("À (optionnel)").fill("23:00");
  await page.getByRole("button", { name: "Ajouter à l'agenda" }).click();
  // An end without its start: nothing is sent, nothing typed is lost.
  await expect(page.getByLabel("Quoi *")).toHaveValue(title);
  await page.getByLabel("De (optionnel)").fill("19:30");
  await page.getByRole("button", { name: "Ajouter à l'agenda" }).click();

  // The day itself is open.
  await expect(page).toHaveURL(/\/agenda\?month=2027-09-11/);
  await expect(page.getByRole("region", { name: "Ce jour-là" })).toContainText(`${title} · 19 h 30 – 23 h`);

  // The view is saved too: wait for it, or the next wait would take its answer for the calendar's.
  const viewSaved = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/agenda"));
  await page.getByRole("button", { name: "Semaine", exact: true }).click();
  await expect(page.getByRole("heading", { name: "6 – 12 septembre 2027" })).toBeVisible();
  await viewSaved;
  const saturday = page.getByRole("button", { name: /^samedi 11 septembre/ });
  await expect(saturday).toContainText(title);

  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/agenda"));
  await page.getByText("Le club", { exact: true }).click();
  await saved;
  await expect(saturday).not.toContainText(title);
  await page.reload();
  await expect(page.getByRole("button", { name: "Semaine", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("checkbox", { name: "Le club" })).not.toBeChecked();
  await expect(async () => {
    await page.getByRole("checkbox", { name: "Le club" }).setChecked(true, { force: true });
    await expect(saturday).toContainText(title, { timeout: 1000 });
  }).toPass();

  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await page.getByRole("button", { name: "Supprimer l'évènement" }).click();
  await expect(page.getByText(title)).toHaveCount(0);

  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  await db.query("update member set agenda_prefs = '{}'");
  await db.end();
});
