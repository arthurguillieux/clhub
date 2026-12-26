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
  await sql(`delete from village_home where member_id = ${ME} or household_id in (select household_id from household_member where member_id = ${ME})`);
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
    // Between admins: nothing on the home page, theirs included; they try the button from the admin page. A member sees nothing of it, anywhere.
    await choose(/Entre admins/);
    await expect(news(page)).toBeVisible();
    await expect(page.getByRole("link", { name: "Entrer au village" })).toBeVisible();

    // A house from a file takes the place of theirs; any other file is refused.
    const load = async (text: string) => {
      await page.getByLabel("Le fichier du plan").setInputFiles({ name: "plan.json", mimeType: "application/json", buffer: Buffer.from(text) });
      await page.getByRole("button", { name: "Remplacer ma maison par ce plan" }).click();
    };
    await load("[]");
    await expect(page.getByText(/n'est pas un plan de maison/)).toBeVisible();
    const { me, homes } = await (await page.request.get("/api/village")).json();
    const { house } = homes.find((h: { members: string[] }) => h.members.includes(me));
    await load(JSON.stringify({ ...house, wall: house.wall === 1 ? 2 : 1 }));
    await page.waitForURL((u) => u.pathname === "/village", { timeout: 90_000 });
    const mine = `member_id = ${ME} or household_id in (select household_id from household_member where member_id = ${ME})`;
    expect((await sql(`select house from village_home where ${mine}`)).map((r) => r.house?.wall)).toContain(house.wall === 1 ? 2 : 1);

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(news(page)).toHaveCount(0);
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

/** My plot and my rooms: added, turned, put away, undone, and all there the next time. */
test("the village: decorating my home", async ({ page }) => {
  test.setTimeout(240_000);
  await setRole("admin");
  await page.goto("/village");
  const start = page.getByRole("button", { name: /Décorer (mon terrain|chez moi)/ });
  await start.click({ timeout: 120_000 });
  const panel = page.getByRole("complementary").filter({ has: page.getByRole("button", { name: "Terminer" }) });
  const tap = (name: string | RegExp) => panel.getByRole("button", { name, exact: typeof name === "string" }).click();
  await tap("Dehors");

  await tap("Banc");
  await expect(panel.getByRole("heading", { name: "Banc" })).toBeVisible();
  await tap("Libre");
  await tap("Tourner ↻");
  await tap("Le même en plus");
  await tap("Vers la droite");
  await tap("Retirer");
  await expect(panel.getByRole("heading", { name: "Banc" })).toHaveCount(0);
  await tap("Annuler");
  await panel.getByRole("tab", { name: "Maison" }).click();
  await tap("Tourner la maison");
  await tap("Vers la gauche");

  await panel.getByRole("tab", { name: "Jardin" }).click();
  await tap(/Objets à gagner/);
  await expect(panel.getByText("Trône doré")).toBeVisible();
  await tap("‹ Retour");

  await tap("Dedans");
  await tap("Piano");
  await expect(panel.getByRole("heading", { name: "Piano" })).toBeVisible();
  await tap("Terminer");
  await expect(start).toBeVisible();

  const kept = async () => (await sql(`select house from village_home where house is not null and (member_id = ${ME} or household_id in (select household_id from household_member where member_id = ${ME}))`))[0]?.house;
  await expect.poll(async () => (await kept())?.items.some((o: { k: string }) => o.k === "piano")).toBe(true);
  expect((await kept()).yard.some((o: { k: string; r: number }) => o.k === "banc" && o.r === 0.5)).toBe(true);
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
