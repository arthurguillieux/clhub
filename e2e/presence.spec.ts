import { test, expect, type Browser, type Page } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";
import { waitForLoggedUrl } from "./helpers/log";

async function signInAs(browser: Browser, baseURL: string, email: string): Promise<Page> {
  const context = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await page.goto("/sign-in");
  await page.getByLabel("Ton adresse mail").fill(email);
  await page.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await expect(page.getByText("Vérifie ta boîte mail")).toBeVisible();
  await page.goto(await waitForLoggedUrl(`Magic link for ${email}:`));
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
  return page;
}

async function setRole(role: "admin" | "member") {
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  await db.query("update member set role = $1 where id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)", [role]);
  await db.end();
}
test.afterEach(() => setRole("member"));

/** Coming back to the page asks again who is here, without waiting for the next beat. */
const refresh = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

test("« Qui est là ? »: the others and their place, never a secret, and not being shown", async ({ page, browser, baseURL }) => {
  await createTestMember("Nour", "e2e-nour@example.com");
  const nour = await signInAs(browser, baseURL!, "e2e-nour@example.com");
  await nour.goto("/jeux/salon/sudoku");
  await expect(nour.getByRole("heading", { name: "Le sudoku" })).toBeVisible();

  // In admin mode, the header has one more pill to fit on a phone.
  await setRole("admin");
  await page.goto("/");
  const logo = page.getByRole("link", { name: /LE CLHUB/ }).first();
  for (let i = 0; i < 3; i++) await logo.click();
  await page.locator('input[name="code"]').fill("e2e-admin-code");
  await page.getByRole("button", { name: "Entrer" }).click();
  await page.waitForURL("**/admin");
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Admin", exact: true })).toBeVisible();

  // The home page and the header say someone is here; the window says where, and leads there.
  await page.goto("/");
  await expect(async () => {
    await refresh(page);
    await expect(page.getByRole("button", { name: /(est|sont) là en même temps que toi/ })).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await page.screenshot({ path: "test-results/presence-accueil.png" });
  // Elsewhere, the header says how many.
  await page.goto("/membres");
  const chip = page.getByRole("button", { name: /en ligne : voir où$/ });
  await expect(chip).toBeVisible();
  await chip.click();
  const box = page.getByRole("dialog", { name: "Qui est là ?" });
  // Members of the tests before this one may still be counted for a minute or two: only Nour's line matters.
  const line = box.getByRole("listitem").filter({ hasText: "Nour" });
  await expect(line.getByText("au calme, dans le salon")).toBeVisible();
  await page.screenshot({ path: "test-results/presence-fenetre.png" });
  await page.setViewportSize({ width: 375, height: 740 });
  await page.screenshot({ path: "test-results/presence-telephone.png" });
  await box.getByRole("button", { name: "Fermer" }).click();
  await expect(box).toHaveCount(0);
  await page.screenshot({ path: "test-results/presence-telephone-accueil.png" });
  // Everything holds in the bar: nothing past the edge, and nothing over its neighbour.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const bar = await page.evaluate(() => [...document.querySelectorAll("[data-site-header] > div > *")].map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.right]));
  for (let i = 1; i < bar.length; i++) expect(bar[i]![0]!).toBeGreaterThanOrEqual(bar[i - 1]![1]!);
  expect(bar.at(-1)![1]!).toBeLessThanOrEqual(375);
  await page.setViewportSize({ width: 1280, height: 720 });

  // A birthday is prepared behind someone's back: the place isn't named.
  await nour.goto("/celebrer/anniversaires");
  await chip.click();
  await expect(async () => {
    await refresh(page);
    await expect(line.getByText("dans le CLHUB")).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await expect(line.getByRole("link", { name: /Y aller aussi/ })).toHaveCount(0);
  await box.getByRole("button", { name: "Fermer" }).click();

  // Nour would rather not be shown: gone for the others, and still so after a reload.
  await nour.goto("/");
  await nour.getByRole("button", { name: /en même temps que toi|Qui est là/ }).click();
  const hers = nour.getByRole("dialog", { name: "Qui est là ?" });
  const box2 = hers.getByRole("checkbox", { name: /Me montrer aux autres/ });
  await box2.click();
  await expect(box2).toBeEnabled();
  await nour.reload();
  await nour.getByRole("button", { name: /en même temps que toi|Qui est là/ }).click();
  await expect(box2).not.toBeChecked({ timeout: 10_000 });
  await page.getByRole("button", { name: /en ligne : voir où$/ }).click();
  await expect(box.getByRole("checkbox")).toBeVisible();
  await expect(async () => {
    await refresh(page);
    await expect(line).toHaveCount(0, { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await nour.context().close();
});
