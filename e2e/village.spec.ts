import { test, expect, type Page } from "@playwright/test";
import { Client } from "pg";

async function sql(text: string, values: unknown[] = []) {
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  try {
    return (await db.query(text, values)).rows;
  } finally {
    await db.end();
  }
}
const ME = "(select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)";
const setRole = (role: "admin" | "member") => sql(`update member set role = $1 where id = ${ME}`, [role]);

async function reset() {
  await setRole("member");
  await sql(`delete from village_member where member_id = ${ME}`);
  await sql("delete from changelog_entry where summary like 'Le village du CLHUB est ouvert%'");
}
test.beforeEach(reset);
test.afterEach(reset);

const news = (page: Page) => page.getByRole("button", { name: /Nouveauté.*Le village du CLHUB/ });

/** Admins first, then everyone: the button, the reveal, the band, and the avatar. */
test("the village: opened by an admin, discovered by a member", async ({ page }) => {
  test.setTimeout(240_000);
  await setRole("admin");
  await page.goto("/");
  const logo = page.getByRole("link", { name: /LE CLHUB/ }).first();
  for (let i = 0; i < 3; i++) await logo.click();
  await page.locator('input[name="code"]').fill("e2e-admin-code");
  await page.getByRole("button", { name: "Entrer" }).click();
  await page.waitForURL("**/admin");
  await page.getByRole("link", { name: /Le village/ }).click();
  const choose = async (name: RegExp) => {
    await page.goto("/admin/village");
    await page.getByRole("radio", { name }).click();
    await expect(page.getByText(/Le village est /)).toBeVisible();
    await expect(page.getByRole("radio", { name })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("radio", { name })).toBeEnabled();
  };

  try {
    // Between admins: a member sees nothing of it, anywhere.
    await choose(/Entre admins/);
    await page.goto("/");
    await expect(news(page)).toBeVisible();
    await setRole("member");
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(news(page)).toHaveCount(0);
    expect((await page.request.get("/api/village")).status()).toBe(404);
    await page.goto("/village");
    await expect(page).toHaveURL((u) => u.pathname === "/"); // sent home

    // Open: the button, and a line in the Nouveautés, once.
    await setRole("admin");
    await choose(/Ouvert à tout le club/);
    await choose(/Ouvert à tout le club/);
    expect(await sql("select 1 from changelog_entry where summary like 'Le village du CLHUB est ouvert%'")).toHaveLength(1);
    await setRole("member");
    await page.goto("/");
    await news(page).click();
    await expect(page.getByText("Bienvenue au village")).toBeVisible({ timeout: 90_000 });
    await page.screenshot({ path: "test-results/village-reveal.png" });
    await page.getByRole("button", { name: "Plus tard" }).click();

    // From now on, the band, with no button any more.
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Entrer au village" }).or(page.getByRole("link", { name: "Le village ›" }))).toBeVisible({ timeout: 60_000 });
    await expect(news(page)).toHaveCount(0);

    // A bear, kept.
    await page.goto("/village?avatar=1");
    await page.getByRole("button", { name: "Ours" }).click({ timeout: 90_000 });
    await page.getByRole("button", { name: "Enregistrer l'avatar" }).click();
    await page.getByRole("button", { name: "Non, seulement au village" }).click({ timeout: 60_000 });
    const [row] = await sql(`select look, discovered_at from village_member where member_id = ${ME}`);
    expect(row.look).toBeTruthy();
    expect(row.discovered_at).toBeTruthy();
  } finally {
    await setRole("admin");
    await choose(/Entre admins/);
  }
});

/** No 3D here: said plainly, and the houses in plain words. */
test("the village: on a device without 3D", async ({ page }) => {
  test.setTimeout(150_000);
  await setRole("admin");
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...more: unknown[]) {
      return kind.includes("webgl") ? null : Reflect.apply(real, this, [kind, ...more]);
    } as typeof real;
  });
  await page.goto("/village");
  await expect(page.getByText("Cet appareil n'affiche pas la 3D")).toBeVisible({ timeout: 90_000 });
});
