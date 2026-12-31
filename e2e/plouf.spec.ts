import { test, expect, devices, type Page } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";
import { waitForLoggedUrl } from "./helpers/log";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";
const shot = (page: Page, name: string) => (process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : undefined);

/** « Plouf ! »: I open a game on a computer, someone joins on their phone, we splash each other, one of us keeps dry. */
test("Plouf: two members, one round, a crown", async ({ page, browser, baseURL }) => {
  test.setTimeout(400_000);
  const stamp = Date.now();
  const mail = `e2e-plouf-${stamp}@example.test`;
  const { memberId } = await createTestMember(`Zoé ${stamp}`, mail);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const other = await browser.newContext({ ...devices["Pixel 7"], baseURL, storageState: { cookies: [], origins: [] } });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto("/jeux/arene");
    await page.getByRole("link", { name: /Plouf !/ }).click();
    await page.getByRole("button", { name: "Ouvrir une partie" }).click();
    await expect(page).toHaveURL(/\/jeux\/plouf\/[0-9a-f-]{36}$/);
    const lobby = page.getByRole("region", { name: "Avant la manche" });
    await expect(lobby.getByRole("list", { name: "Qui joue" }).getByRole("listitem")).toHaveCount(3);
    await lobby.getByRole("button", { name: "La neige" }).click();
    await expect(lobby.getByRole("button", { name: "La neige" })).toHaveAttribute("aria-pressed", "true");

    // Invited: a notification that leads there.
    await lobby.getByRole("button", { name: "Inviter des membres" }).click();
    await page.getByRole("dialog").getByRole("button", { name: `Zoé ${stamp}` }).click();
    await page.getByRole("button", { name: "Envoyer l’invitation" }).click();
    await expect(lobby.getByText("C'est envoyé.")).toBeVisible();
    const told = (await db.query("select payload from notification where member_id = $1 and kind = 'plouf.invited'", [memberId])).rows;
    expect(told).toHaveLength(1);

    const friend = await other.newPage();
    friend.on("pageerror", (e) => errors.push(e.message));
    await friend.goto("/sign-in");
    await friend.getByLabel("Ton adresse mail").fill(mail);
    await friend.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
    await expect(friend.getByText("Vérifie ta boîte mail")).toBeVisible();
    await friend.goto(await waitForLoggedUrl(`Magic link for ${mail}:`));
    await friend.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
    await friend.goto(`/jeux/plouf/${told[0].payload.gameId}`);
    const theirs = friend.getByRole("region", { name: "Avant la manche" });
    await expect(theirs).toBeVisible({ timeout: 90_000 });
    // Each sees the other come in, and what the other changes.
    await expect(lobby.getByRole("list", { name: "Qui joue" })).toContainText("Zoé");
    await theirs.getByRole("group", { name: /Joueurs en plus/ }).getByRole("button", { name: "0", exact: true }).click();
    await expect(lobby.getByRole("list", { name: "Qui joue" }).getByRole("listitem")).toHaveCount(2);
    await shot(friend, "plouf-attente-tel");
    await shot(page, "plouf-attente");

    await lobby.getByRole("button", { name: "Lancer la manche" }).click();
    const place = page.getByRole("button", { name: "Poser une boule" });
    await expect(place).toBeVisible();
    await expect(friend.getByRole("button", { name: "Poser une boule" })).toBeVisible();
    // I put some at my feet, a step apart, and stay there: I am soaked, the other is crowned.
    await page.waitForTimeout(3600);
    const dry = friend.getByRole("heading", { name: "Tu restes au sec !" });
    let pictures = 0;
    await expect(async () => {
      await page.keyboard.press("Space");
      await page.keyboard.press("ArrowRight", { delay: 250 });
      await page.keyboard.press("Space");
      if (!pictures++) {
        await shot(page, "plouf-manche");
        await shot(friend, "plouf-manche-tel");
      }
      await expect(dry).toBeVisible({ timeout: 6000 });
    }).toPass({ timeout: 90_000 });
    await expect(page.getByRole("heading", { name: "Zoé reste au sec" })).toBeVisible();
    await expect(page.getByLabel("1 manche gagnée")).toBeVisible();
    await shot(friend, "plouf-fin-tel");

    // Again, from the phone this time; then they go, and I am told.
    await friend.getByRole("button", { name: "Rejouer une manche" }).click();
    await expect(place).toBeVisible();
    await friend.getByRole("link", { name: "Quitter la partie" }).click();
    await expect(friend).toHaveURL(/\/jeux\/plouf$/);
    await expect(friend.getByRole("link", { name: /Rejoindre la partie/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tu restes au sec !" })).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: "Changer les réglages" }).click();
    await expect(lobby.getByRole("list", { name: "Qui joue" }).getByRole("listitem")).toHaveCount(1);
    expect(errors).toEqual([]);
  } finally {
    await other.close();
    await db.query("delete from notification where member_id = $1", [memberId]);
    await db.query('delete from "user" where email = $1', [mail]);
    await db.end();
  }
});

/** A game that nobody holds any more says so, and leads to the others. */
test("Plouf: an old link", async ({ page }) => {
  await page.goto("/jeux/plouf/00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { name: "Partie terminée" })).toBeVisible();
  await page.getByRole("link", { name: "Voir les parties" }).click();
  await expect(page.getByRole("button", { name: "Ouvrir une partie" })).toBeVisible();
});
