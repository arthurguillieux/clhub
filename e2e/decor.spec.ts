import { test, expect, type Page } from "@playwright/test";
import { Client } from "pg";

async function setRole(role: "admin" | "member") {
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  await db.query("update member set role = $1 where id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)", [role]);
  await db.end();
}
test.afterEach(() => setRole("member"));

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/decor-${name}.png` });

/** The décor of the whole club, whatever today's date: chosen by an admin, worn by the pages and the Salon, taken off by a member. */
test("décors: an admin chooses, the club wears it, a device can take it off", async ({ page }) => {
  const html = page.locator("html");
  const garland = page.locator("svg[data-garland]");
  await setRole("admin");
  await page.goto("/");
  const logo = page.getByRole("link", { name: /LE CLHUB/ }).first();
  for (let i = 0; i < 3; i++) await logo.click();
  await page.locator('input[name="code"]').fill("e2e-admin-code");
  await page.getByRole("button", { name: "Entrer" }).click();
  await page.waitForURL("**/admin");

  await page.getByRole("link", { name: /Décor du club/ }).click();
  const choose = async (name: RegExp) => {
    await page.goto("/admin/decor");
    // A click before the page has woken up is lost: again until the club answers.
    await expect(async () => {
      await page.getByRole("radio", { name }).click();
      await expect(page.getByText(/Décor du club : /)).toBeVisible({ timeout: 8000 });
    }).toPass({ timeout: 60_000 });
    await expect(page.getByRole("radio", { name })).toBeEnabled();
  };

  try {
    // No décor: the CLHUB as ever, and no button in the Salon.
    await choose(/Aucun décor/);
    await expect(html).not.toHaveAttribute("data-decor");
    await page.goto("/jeux/salon");
    await expect(page.getByRole("button", { name: /le décor$/ })).toHaveCount(0);
    await expect(garland).toHaveCount(0);

    // Halloween, out of its season too.
    await choose(/Halloween/);
    await expect(html).toHaveAttribute("data-decor", "halloween");
    await shot(page, "admin");
    await page.goto("/");
    await expect(html).toHaveAttribute("data-decor", "halloween");
    await expect(garland).toHaveCount(1);
    await shot(page, "halloween-accueil");
    await page.goto("/jeux/salon");
    await expect(page.getByText("Le salon joue à se faire peur")).toBeVisible();
    await expect(page.getByText("Le salon a mis son habit de Noël")).toBeHidden();
    await shot(page, "halloween-salon");

    // Christmas, on a computer, in the light, on a phone; the games keep their whole screen.
    await choose(/^Noël|Noël Guirlande/);
    await page.goto("/");
    await expect(html).toHaveAttribute("data-decor", "noel");
    await shot(page, "noel-accueil");
    await page.goto("/pretotheque");
    await shot(page, "noel-pretotheque");
    await page.setViewportSize({ width: 375, height: 740 });
    await page.goto("/partager");
    await shot(page, "noel-telephone");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await page.goto("/jeux/arcade");
    await expect(garland).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.context().addCookies([{ name: "clhub_theme", value: "light", domain: "localhost", path: "/" }]);
    await page.goto("/");
    await shot(page, "noel-clair");
    await page.context().clearCookies({ name: "clhub_theme" });

    // Taken off in the Salon: off everywhere on this device, still so after a reload; put back in the settings.
    await page.goto("/jeux/salon");
    await expect(page.getByText("Le salon a mis son habit de Noël")).toBeVisible();
    await page.getByRole("button", { name: "Retirer le décor" }).click();
    await expect(html).not.toHaveAttribute("data-decor");
    await page.goto("/");
    await expect(html).not.toHaveAttribute("data-decor");
    await expect(garland).toHaveCount(0);
    await page.goto("/settings/apparence");
    await page.getByRole("checkbox", { name: /Les décors de saison/ }).check();
    await expect(html).toHaveAttribute("data-decor", "noel");
  } finally {
    await choose(/Automatique/);
  }
});
