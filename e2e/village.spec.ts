import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { waitForLoggedUrl } from "./helpers/log";
import { entryOf, ROOM } from "../src/modules/village/domain/house";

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

const NEXT_DOOR = "voisin@village.test";

async function reset() {
  await setRole("member");
  await sql(`delete from village_member where member_id = ${ME}`);
  await sql(`delete from village_chest_opened where member_id = ${ME}`);
  await sql(`delete from village_souvenir where member_id = ${ME}`);
  await sql(`delete from village_light where by_member = ${ME}`);
  await sql(`update member set birthday = null where id = ${ME}`);
  await sql("delete from village_chest where title = 'Des oiseaux (essai)'");
  await sql("delete from club_setting where key in ('village.founders', 'village.east')");
  await sql(`delete from village_tower where member_id = ${ME}`);
  await sql(`delete from village_bottle where by_member = ${ME}`);
  await sql("delete from village_crop");
  await sql("delete from village_goat");
  await sql(`delete from village_gnome where member_id = ${ME}`);
  await sql("delete from village_note where home_id is null");
  await sql("delete from notification where kind = 'village.chest' and payload->>'title' = 'Des oiseaux (essai)'");
  await sql(`delete from village_home where member_id = ${ME} or household_id in (select household_id from household_member where member_id = ${ME})`);
  await sql(`delete from village_home where member_id in (select m.id from member m join "user" u on u.id = m.user_id where u.email = '${NEXT_DOOR}')`);
  await sql(`delete from "user" where email = '${NEXT_DOOR}'`);
  await sql("delete from \"user\" where email like 'budget%@village.test'");
  await sql("delete from changelog_entry where summary like 'Le village du CLHUB est ouvert%'");
}
/** My house stands already, but in the first test: there, it is made to appear. */
test.beforeEach(async () => {
  await reset();
  await sql(`insert into village_member (member_id, raised_at) values (${ME}, now())`);
});
test.afterEach(async ({ page }) => {
  // Leaving writes down where one was: before the rows go, not in the middle of the next scenario.
  await page.goto("about:blank").catch(() => {});
  await page.waitForTimeout(300);
  await reset();
});

/** One comes back where one was the last time: for a scenario that sets off from the square every time. */
async function fromTheSquare(page: Page) {
  // Leaving writes down where one was, and only then can it be forgotten.
  await page.goto("about:blank");
  await page.waitForTimeout(300);
  await sql(`update village_member set last_spot = null where member_id = ${ME}`);
  await page.goto("/village");
}

const news = (page: Page) => page.getByRole("button", { name: /Nouveauté.*Le village du CLHUB/ });

/** Admins first, then everyone: the button, the reveal, the band, and the avatar. */
test("the village: opened by an admin, discovered by a member", { tag: "@v3" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await sql(`delete from village_member where member_id = ${ME}`);
  const next = randomUUID();
  await sql(`insert into "user" (id, name, email, email_verified) values ($1, 'Voisin', $2, true)`, [next, NEXT_DOOR]);
  await sql("insert into member (user_id, role) values ($1, 'member')", [next]);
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
    await expect(page.getByRole("radio", { name })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("radio", { name })).toBeEnabled();
    const saved = String((await sql("select value from club_setting where key = 'village'"))[0]?.value);
    expect(saved).toContain(String(name).includes("Ouvert") ? "open" : "admins");
  };

  try {
    // Between admins: nothing on the home page, theirs included; they try the button from the admin page. A member sees nothing of it, anywhere.
    await choose(/Entre admins/);
    await expect(news(page)).toBeVisible();
    await expect(page.getByRole("link", { name: "Entrer au village" })).toBeVisible();

    // Who has come, and who hasn't yet.
    await expect(page.getByRole("region", { name: "Qui a sa maison" }).locator("div", { hasText: "Pas encore de maison" })).toContainText("Voisin");

    // Whose portraits hang in the founders' wing.
    const wing = page.getByRole("region", { name: "L'aile des fondateurs" });
    await wing.getByRole("group", { name: /L'aile bleue/ }).getByLabel("Fondateur").selectOption({ index: 1 });
    await wing.getByRole("button", { name: "Accrocher les portraits" }).click();
    await expect(page.getByText("Les portraits sont accrochés")).toBeVisible();
    expect(await sql("select value from club_setting where key = 'village.founders'")).toHaveLength(1);
    await sql("delete from club_setting where key = 'village.founders'");
    await sql("delete from changelog_entry where summary like '%aile des fondateurs%'");

    // A chest for every house: chosen from pictures, sent, reworded, taken back.
    const chests = page.getByRole("region", { name: "Les coffres" });
    const gift = chests.locator("form button[aria-pressed]").first();
    await expect(gift.locator("img")).toBeVisible();
    await gift.click();
    await chests.getByLabel("Titre").fill("Des oiseaux (essai)");
    await chests.getByRole("button", { name: "Envoyer le coffre" }).click();
    const sent = chests.getByRole("list", { name: "Coffres envoyés" }).getByRole("listitem").first(); // the latest
    await expect(sent).toContainText("Des oiseaux (essai)");
    await expect(sent).toContainText("pas encore ouvert");
    // Nobody hears of it before the opening, but the admins who went in by themselves.
    expect(await sql(`select 1 from notification where kind = 'village.chest' and payload->>'title' = 'Des oiseaux (essai)' and member_id = ${ME}`)).toHaveLength(0);
    await sent.getByRole("button", { name: "Modifier le texte" }).click();
    await sent.getByLabel("Petit mot").fill("De quoi les accueillir.");
    await sent.getByRole("button", { name: "Enregistrer le texte" }).click();
    await expect(sent).toContainText("De quoi les accueillir.");
    await sent.getByRole("button", { name: "Reprendre le coffre" }).click();
    await page.getByRole("button", { name: "Reprendre le coffre" }).last().click();
    await expect(sent).toContainText("repris");

    // A house from a file takes the place of theirs; any other file is refused.
    const load = async (text: string) => {
      await page.getByLabel("Le fichier du plan").setInputFiles({ name: "plan.json", mimeType: "application/json", buffer: Buffer.from(text) });
      await page.getByRole("button", { name: "Remplacer ma maison par ce plan" }).click();
    };
    // Any house of the village may be chosen; a copy of a decorated one is offered first.
    const whose = page.getByLabel("Pour quelle maison");
    await whose.selectOption({ label: "Voisin" });
    const { homes: all, people } = await (await page.request.get("/api/village")).json();
    const nextDoor = people.find((p: { name: string }) => p.name === "Voisin").id;
    const theirs = all.find((h: { members: string[] }) => h.members.includes(nextDoor)).house;
    await page.getByLabel("Le fichier du plan").setInputFiles({ name: "plan.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ ...theirs, wall: theirs.wall === 1 ? 2 : 1 })) });
    await page.screenshot({ path: "test-results/village-plan.png", fullPage: true });
    await page.getByRole("button", { name: "Remplacer la maison par ce plan (Voisin)" }).click();
    await expect(page.getByText("La maison est en place : Voisin")).toBeVisible();
    expect((await sql("select house from village_home where member_id = $1", [nextDoor]))[0]?.house?.wall).toBe(theirs.wall === 1 ? 2 : 1);
    await whose.selectOption({ index: 0 });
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
    await expect(news(page)).toBeVisible();
    // The button of the opening mail: straight to the surprise.
    await page.goto("/?village=1");
    await expect(page.getByText("Bienvenue au village")).toBeVisible({ timeout: 90_000 });
    await page.screenshot({ path: "test-results/village-reveal.png" });
    await page.getByRole("button", { name: "Plus tard" }).click();

    // From now on, the band, with no button any more.
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Entrer au village" }).or(page.getByRole("link", { name: "Le village ›" }))).toBeVisible({ timeout: 150_000 });
    await expect(news(page)).toHaveCount(0);
    await page.screenshot({ path: "test-results/village-band.png" });

    // On 31 December, from 23:30: straight to the Agora. The server's own clock is out of reach, so that this page's is believed.
    const late = await page.context().newPage();
    await late.route("**/api/heure", (r) => r.abort());
    await late.clock.install({ time: new Date("2026-12-31T23:40:00+01:00") });
    await late.goto("/");
    await expect(late.getByRole("link", { name: /Minuit dans.*Rejoindre l'Agora/ })).toHaveAttribute("href", "/village?minuit=1");
    await late.close();

    // No house of mine yet, nor any plot kept for me: I choose one, and it appears there. Then a bear, kept.
    const mineNow = async () => {
      const all = await (await page.request.get("/api/village")).json();
      return { up: all.homes.find((h: { members: string[] }) => h.members.includes(all.me)).up, chests: all.chests.length };
    };
    expect(await mineNow()).toEqual({ up: false, chests: 0 });
    await page.goto("/village");
    await page.getByRole("button", { name: "Demander un terrain" }).click({ timeout: 90_000 });
    await expect(page.locator(".vg-lb", { hasText: "Libre" })).toHaveCount(6, { timeout: 90_000 });
    await page.screenshot({ path: "test-results/village-terrains.png" });
    await expect(page.getByRole("button", { name: "Faire apparaître ma maison ici" })).toBeDisabled();
    await page.getByRole("radiogroup", { name: "Les terrains libres" }).getByRole("radio").nth(1).click();
    await page.screenshot({ path: "test-results/village-terrain.png" });
    await page.getByRole("button", { name: "Faire apparaître ma maison ici" }).click({ timeout: 90_000 });
    await expect(page.getByRole("heading", { name: "Te voilà chez toi !" })).toBeVisible({ timeout: 150_000 });
    expect((await mineNow()).up).toBe(true);
    expect((await mineNow()).chests).toBeGreaterThan(0);
    // Another plot, all things considered: the house goes there.
    const plotNow = async () => {
      const all = await (await page.request.get("/api/village")).json();
      return all.homes.find((h: { members: string[] }) => h.members.includes(all.me)).plot;
    };
    const before = await plotNow();
    await page.getByRole("button", { name: "Fermer le panneau" }).click();
    await page.getByRole("button", { name: "Personnaliser" }).click();
    await page.getByRole("button", { name: /Changer de terrain/ }).click();
    await page.getByRole("radiogroup", { name: "Les terrains libres" }).getByRole("radio").nth(2).click();
    await page.getByRole("button", { name: "Installer ma maison ici" }).click();
    await expect(page.getByText("Ta maison est installée sur son nouveau terrain")).toBeVisible({ timeout: 150_000 });
    expect(await plotNow()).not.toBe(before);
    await page.screenshot({ path: "test-results/village-demenage.png" });
    await page.goto("/village?avatar=1");
    await page.getByRole("button", { name: "Ours" }).click({ timeout: 90_000 });
    // The choices stop above the bottom of the screen: beyond, nobody could reach the last ones.
    const choices = (await page.getByRole("tabpanel").boundingBox())!;
    expect(choices.y + choices.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await page.getByRole("button", { name: "Enregistrer l'avatar" }).click();
    await page.getByRole("button", { name: "Non, seulement au village" }).click({ timeout: 150_000 });
    const [row] = await sql(`select look, discovered_at from village_member where member_id = ${ME}`);
    expect(row.look).toBeTruthy();
    expect(row.discovered_at).toBeTruthy();
  } finally {
    await setRole("admin");
    await choose(/Entre admins/);
  }
});

/** New Year's Eve as an admin tries it: the last minute, midnight, confetti; and who is here. */
test("the village: midnight in the Agora", { tag: "@v3" }, async ({ page }) => {
  test.setTimeout(180_000);
  await setRole("admin");
  await page.goto("/village?essai=reveillon");
  await expect(page.getByText("Tout le monde devant le sapin !")).toBeVisible({ timeout: 90_000 });
  await expect(page.getByRole("button", { name: "Personnaliser" })).toBeHidden();
  await page.getByRole("button", { name: "Lancer des confettis" }).click();
  await expect(page.locator(".vg-ny-figure")).toBeVisible({ timeout: 150_000 });
  await expect(page.locator(".vg-ny-shout")).toContainText("Bonne année", { timeout: 30_000 });
  await page.screenshot({ path: "test-results/village-midnight.png" });
  await page.getByRole("button", { name: /en ligne : voir qui est où/ }).click({ timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Qui est là ?" })).toBeVisible();

  await page.goto("/village?tele=1");
  await expect(page.getByRole("button", { name: "Lancer en plein écran" })).toBeVisible({ timeout: 90_000 });
});

/** The rink, a line over my head, a word for everyone in the Agora and one in a letterbox. */
test("the village: skating, speaking up, and words for the others", { tag: "@v1" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  const line = `Qui patine ? ${Date.now() % 10_000}`;
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, json: { ...(await res.json()), chests: [] } });
  });
  await page.goto("/village");
  await page.getByRole("button", { name: "Dire quelque chose" }).click({ timeout: 120_000 });
  await page.getByLabel(/au-dessus de ta tête/).fill(line);
  await page.getByRole("button", { name: "Afficher la bulle" }).click();
  await expect(page.locator(".vg-voice", { hasText: line })).toBeVisible();

  // The pond is only frozen in winter.
  if (await page.locator(".vg-lb", { hasText: "La patinoire" }).count()) {
    await page.locator(".vg-lb", { hasText: "La patinoire" }).dispatchEvent("click");
    await page.getByRole("button", { name: "Chausser les patins" }).click({ timeout: 150_000 });
    await page.getByRole("button", { name: "Pirouette" }).click({ timeout: 30_000 });
    await page.getByRole("button", { name: "Ranger les patins" }).click();
    await expect(page.getByRole("button", { name: "Pirouette" })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Dire quelque chose" }).click();
  await page.getByRole("button", { name: "Effacer la bulle" }).click();
  await expect(page.locator(".vg-voice")).toHaveCount(0);
  // The bubble is gone, what was said stays in the conversation, until it is taken back from there.
  await expect(page.locator("#vg-say")).toHaveCount(0);
  await page.getByRole("button", { name: "Dire quelque chose" }).click();
  const said = page.getByRole("list", { name: "Ce qui s'est dit depuis ton arrivée" }).getByRole("listitem").filter({ hasText: line });
  await expect(said).toHaveCount(1);
  await said.getByRole("button", { name: /^Supprimer/ }).click();
  await expect(said).toHaveCount(0);
  await page.keyboard.press("Escape");

  // Far enough, the village is a little planet.
  const down = page.getByRole("button", { name: "Redescendre" });
  await expect(async () => {
    await page.getByRole("button", { name: "S'éloigner" }).click();
    await expect(down).toBeVisible({ timeout: 1000 });
  }).toPass();
  await down.click();
  await expect(down).toHaveCount(0);

  // The board of the club, on the square: one goes there on foot.
  await page.locator(".vg-lb", { hasText: /^(Le panneau|Du nouveau)/ }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await expect(page.getByRole("heading", { name: "Le panneau du club" })).toBeVisible();
  // First the news of the club, then everyone's words, then the dates.
  const news = page.getByRole("tabpanel", { name: "Nouveautés" }).getByRole("listitem").first();
  await expect(news).toBeVisible();
  // Dark ink on a pale sheet, whatever the theme.
  await expect(news).toHaveCSS("background-color", "rgb(255, 250, 240)");
  await expect(news).toHaveCSS("color", "rgb(47, 33, 20)");
  await page.getByRole("tab", { name: "Dates" }).click();
  await expect(page.getByText("Bientôt à l'agenda")).toBeVisible();
  await page.getByRole("tab", { name: "Petits mots" }).click();
  await page.getByLabel("Laisser un mot").fill(line);
  await page.getByRole("button", { name: "Épingler" }).click();
  const word = page.getByRole("listitem").filter({ hasText: line });
  await expect(word).toBeVisible();
  await page.getByRole("button", { name: "Fermer le panneau" }).click();

  // No door opens from afar: one goes in through the door, next to it, whatever is pinned outside.
  await page.locator(".vg-lb", { hasText: "L'Agora" }).dispatchEvent("click");
  await page.getByRole("button", { name: "Entrer dans l'Agora" }).click({ timeout: 150_000 });
  await expect(page.locator(".vg-lb", { hasText: "Le musée" })).toHaveCount(1, { timeout: 90_000 });

  // One comes back where one was. Out on the square, the word is read from afar, and taken down.
  await page.goto("/village");
  await expect(page.locator(".vg-lb", { hasText: "Le musée" })).toHaveCount(1, { timeout: 150_000 });
  await page.getByRole("button", { name: "Sortir au village" }).first().dispatchEvent("click");
  await page.locator(".vg-lb", { hasText: line }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await word.getByRole("button", { name: "Décrocher" }).dispatchEvent("click");
  await page.getByRole("button", { name: "Décrocher le mot" }).click();
  await expect(word).toHaveCount(0);
  await expect(page.locator(".vg-lb", { hasText: line })).toHaveCount(0);
});

/** Her wing: through its door, to the fire, where a woman of the club leaves what she wrote. The others only watch. */
test("the village: the wing of Sekhmet", { tag: "@v2" }, async ({ page }) => {
  test.setTimeout(420_000);
  await setRole("admin");
  await sql(`insert into club_setting (key, value) select 'village.founders', jsonb_build_array(jsonb_build_object('id', id, 'seat', 3, 'totem', 13, 'motto', null)) from member where id = ${ME}`);
  let woman = false;
  const sent: string[] = [];
  page.on("request", (r) => sent.push(r.postData() ?? ""));
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch({ timeout: 150_000 });
    await r.fulfill({ response: res, json: { ...(await res.json()), chests: [], woman } });
  });
  for (woman of [false, true]) {
    await fromTheSquare(page);
    await page.locator(".vg-lb", { hasText: "L'Agora" }).dispatchEvent("click", undefined, { timeout: 120_000 });
    await page.getByRole("button", { name: "Entrer dans l'Agora" }).click({ timeout: 150_000 });
    await page.locator(".vg-lb", { hasText: "L'aile de Sekhmet" }).dispatchEvent("click", undefined, { timeout: 90_000 });
    await page.locator(".vg-lb", { hasText: "La Fureur" }).dispatchEvent("click", undefined, { timeout: 90_000 });
    await page.locator(".vg-lb", { hasText: "Le grimoire" }).dispatchEvent("click", undefined, { timeout: 90_000 });
    await expect(page.getByRole("heading", { name: "Le grimoire" })).toBeVisible();
    if (woman) break;
    await expect(page.getByText("Seules les femmes du club")).toBeVisible();
    await expect(page.getByRole("button", { name: "Jeter au feu" })).toHaveCount(0);
  }
  await page.getByLabel(/laisser au feu/).fill("Une vieille colère");
  await page.getByRole("button", { name: "Jeter au feu" }).click();
  await expect(page.getByText("C'est parti en fumée.")).toBeVisible({ timeout: 150_000 });
  // What was written never left the page.
  expect(sent.filter((body) => body.includes("colère"))).toEqual([]);
  // At the Source, one walks to the water and leaves a light on it; one takes it back.
  await page.locator(".vg-out").dispatchEvent("click", undefined, { timeout: 150_000 });
  await expect(page.locator(".vg-out", { hasText: "Retour à l'Agora" })).toBeAttached({ timeout: 150_000 });
  await page.locator(".vg-lb", { hasText: "La Source" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await expect(page.locator(".vg-out", { hasText: "Retour au temple" })).toBeAttached({ timeout: 90_000 });
  const lay = page.getByRole("button", { name: "Déposer une lumière" });
  await expect(async () => {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(1500);
    await page.keyboard.up("ArrowUp");
    await expect(lay).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 90_000 });
  await lay.click();
  await page.getByLabel(/Un mot/).fill("On pense à toi");
  await page.getByRole("button", { name: "Déposer la lumière sur l'eau" }).click();
  await page.getByRole("button", { name: "Voir les lumières" }).click({ timeout: 150_000 });
  await page.getByRole("button", { name: /Ta lumière/ }).click();
  await expect(page.getByText("On pense à toi")).toBeVisible();
  await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  await page.getByRole("button", { name: "Reprendre la lumière" }).click();
  await expect(page.getByRole("button", { name: "Voir les lumières" })).toHaveCount(0, { timeout: 30_000 });
});

/** The library behind the wing of the Bear, open to every member: its organ is heard in the village as it is played. */
test("the village: the organ of the library", { tag: "@v3" }, async ({ page, browser, baseURL }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await sql(`insert into club_setting (key, value) select 'village.founders', jsonb_build_array(jsonb_build_object('id', id, 'seat', 0, 'totem', 1, 'motto', null)) from member where id = ${ME}`);
  const [neighbour] = await sql("insert into \"user\" (id, name, email, email_verified) values ($1, 'Voisine Essai', $2, true) returning id", [randomUUID(), NEXT_DOOR]);
  await sql("insert into member (user_id, role) values ($1, 'admin')", [neighbour!.id]);
  await sql("insert into village_member (member_id, raised_at) select id, now() from member where user_id = $1", [neighbour!.id]);
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch({ timeout: 150_000 });
    await r.fulfill({ response: res, json: { ...(await res.json()), chests: [] } });
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fromTheSquare(page);
  await page.locator(".vg-lb", { hasText: "L'Agora" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Entrer dans l'Agora" }).click({ timeout: 150_000 });
  if (process.env.SHOTS) {
    await expect(page.locator(".vg-door")).toHaveCount(0, { timeout: 60_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${process.env.SHOTS}/porte-ours.png` });
  }
  await page.locator(".vg-lb", { hasText: "L'aile de l'Ours" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  const cost = () => page.evaluate(() => (document.querySelector("canvas.vg-canvas") as (HTMLCanvasElement & { cost?: { place: string; strokes: number; triangles: number } }) | null)?.cost);
  await expect.poll(async () => (await cost())?.place, { timeout: 120_000 }).toBe("livres");
  // Its budget, as for the other places (at the end of this file): nobody comes back straight in here.
  const { strokes, triangles } = (await cost())!;
  expect([strokes, triangles / 1000].map(Math.round)).toEqual([Math.min(Math.round(strokes), 30), Math.min(Math.round(triangles / 1000), 240)]);
  // On the way, the bear on the floor: one sees the whole library for a few seconds, then one is back.
  const vertigo = page.getByRole("button", { name: "Vertige" });
  await expect(async () => {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(250);
    await page.keyboard.up("ArrowUp");
    await expect(vertigo).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 120_000 });
  await vertigo.click();
  await expect(vertigo).toHaveCount(0);
  if (process.env.SHOTS) {
    await page.waitForTimeout(4500);
    await page.screenshot({ path: `${process.env.SHOTS}/vertige.png` });
  }
  await expect(vertigo).toBeVisible({ timeout: 60_000 });
  // Straight ahead, to the keyboards.
  const sit = page.getByRole("button", { name: "Jouer de l'orgue" });
  await expect(async () => {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(1500);
    await page.keyboard.up("ArrowUp");
    await expect(sit).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 120_000 });
  await sit.click();
  const organ = page.getByRole("region", { name: "L'orgue" });
  await expect(organ).toBeVisible();
  if (process.env.SHOTS) {
    await page.waitForTimeout(6000);
    await page.screenshot({ path: `${process.env.SHOTS}/orgue.png` });
    await page.setViewportSize({ width: 390, height: 780 });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: `${process.env.SHOTS}/orgue-tel.png` });
    await page.setViewportSize({ width: 1280, height: 720 });
  }

  const other = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const friend = await other.newPage();
  await friend.goto("/sign-in");
  await friend.getByLabel("Ton adresse mail").fill(NEXT_DOOR);
  await friend.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await expect(friend.getByText("Vérifie ta boîte mail")).toBeVisible();
  await friend.goto(await waitForLoggedUrl(`Magic link for ${NEXT_DOOR}:`));
  await friend.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
  await friend.goto("/village");
  await expect(friend.getByRole("button", { name: "Dire quelque chose" })).toBeVisible({ timeout: 150_000 });

  // One piece by itself, then my own hand over it, with the letters of the computer.
  await organ.getByRole("group", { name: "Les morceaux que l'orgue joue tout seul" }).getByRole("button").first().click();
  await expect(friend.getByText(/joue de l'orgue/)).toBeVisible({ timeout: 30_000 });
  await friend.getByRole("button", { name: "Couper le son" }).dispatchEvent("click");
  await expect(friend.getByRole("button", { name: "Remettre le son" })).toBeVisible();
  // The piece goes over that key too, and lets it go: struck again until it stays down.
  await expect(async () => {
    await page.keyboard.up("KeyE");
    await page.keyboard.down("KeyE");
    await expect(organ.locator('[data-n="64"]')).toHaveAttribute("data-on", "1", { timeout: 2000 });
  }).toPass({ timeout: 60_000 });
  await page.keyboard.up("KeyE");
  await expect(organ.locator('[data-n="64"]')).not.toHaveAttribute("data-on", "1");
  await organ.getByRole("button", { name: "Quitter l'orgue" }).click();
  await expect(organ).toHaveCount(0);
  await expect(friend.getByText(/joue de l'orgue/)).toHaveCount(0, { timeout: 30_000 });
  expect(errors).toEqual([]);
  await other.close();
});

/** Out of the library backwards, the eye right against the wall: whoever comes out is seen in the Agora. */
test("the village: out of the library", { tag: "@v5" }, async ({ page }) => {
  test.setTimeout(420_000);
  await setRole("admin");
  await sql(`insert into club_setting (key, value) select 'village.founders', jsonb_build_array(jsonb_build_object('id', id, 'seat', 0, 'totem', 1, 'motto', null)) from member where id = ${ME}`);
  await sql(`update village_member set last_spot = '{"s":"agora","x":9,"y":9,"a":0,"up":0,"pose":null}' where member_id = ${ME}`);
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch({ timeout: 150_000 });
    await r.fulfill({ response: res, json: { ...(await res.json()), chests: [] } });
  });
  await page.goto("/village");
  await page.locator(".vg-lb", { hasText: "L'aile de l'Ours" }).dispatchEvent("click", undefined, { timeout: 150_000 });
  await expect.poll(() => page.evaluate(() => (document.querySelector("canvas.vg-canvas") as (HTMLCanvasElement & { cost?: { place: string } }) | null)?.cost?.place), { timeout: 120_000 }).toBe("livres");
  await expect(page.locator(".vg-door")).toHaveCount(0, { timeout: 60_000 });
  const out = page.getByRole("button", { name: "Retourner à l'Agora" });
  const me = page.locator(".vg-me");
  await expect(async () => {
    await page.keyboard.down("ArrowDown");
    await page.waitForTimeout(1500);
    await page.keyboard.up("ArrowDown");
    await expect(out).toBeVisible({ timeout: 2000 });
    // So close, one is not in one's own way.
    await expect(me).toHaveCSS("opacity", "0", { timeout: 2000 });
  }).toPass({ timeout: 150_000 });
  await out.click();
  await expect(page.locator(".vg-lb", { hasText: "L'aile de l'Ours" })).toBeAttached({ timeout: 90_000 });
  await expect(page.locator(".vg-door")).toHaveCount(0, { timeout: 60_000 });
  await expect(me).toHaveCSS("opacity", "1", { timeout: 30_000 });
});

/** In the ring, one plants a banner to challenge someone; it can be taken back until they answer, and then one goes and plays. */
test("the village: a challenge in the ring", async ({ page }) => {
  test.setTimeout(420_000);
  await setRole("admin");
  await sql(`insert into club_setting (key, value) select 'village.founders', jsonb_build_array(jsonb_build_object('id', id, 'seat', 3, 'totem', 13, 'motto', null)) from member where id = ${ME}`);
  const next = randomUUID();
  await sql(`insert into "user" (id, name, email, email_verified) values ($1, 'Voisin', $2, true)`, [next, NEXT_DOOR]);
  await sql("insert into member (user_id, role) values ($1, 'member')", [next]);
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch({ timeout: 150_000 });
    await r.fulfill({ response: res, json: { ...(await res.json()), chests: [] } });
  });
  await fromTheSquare(page);
  await page.locator(".vg-lb", { hasText: "L'Agora" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Entrer dans l'Agora" }).click({ timeout: 150_000 });
  await page.locator(".vg-lb", { hasText: "L'aile de Sekhmet" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await page.locator(".vg-lb", { hasText: "Le Cercle" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  const panel = page.getByRole("complementary", { name: "Panneau du village" });
  await expect(panel.getByRole("heading", { name: "Le Cercle" })).toBeVisible({ timeout: 90_000 });
  const plant = async () => {
    await panel.getByLabel("Qui défies-tu ?").selectOption({ label: "Voisin" });
    await panel.getByRole("button", { name: "Morpion" }).click();
    await panel.getByRole("button", { name: "Planter ma bannière" }).click();
    await expect(panel.getByText("On attend la réponse de Voisin.")).toBeVisible({ timeout: 60_000 });
  };
  await plant();
  // It stands there, with their name on it; then it is taken back.
  await expect(page.locator(".vg-lb", { hasText: "Voisin" })).toBeAttached({ timeout: 60_000 });
  await panel.getByRole("button", { name: "Reprendre ma bannière" }).click();
  await panel.getByRole("group").getByRole("button", { name: "Reprendre ma bannière" }).click();
  await expect(panel.getByText("On attend la réponse de Voisin.")).toHaveCount(0, { timeout: 60_000 });
  await plant();
  await sql("update duel set status = 'playing' where guest_id in (select id from member where user_id = $1)", [next]);
  await fromTheSquare(page);
  const rows = await sql("select circle from duel where guest_id in (select id from member where user_id = $1)", [next]);
  expect(rows).toEqual([{ circle: true }]);
});

/** The road to the south: a professor stops whoever sets off on it, by either way, and shows them round the Agora; who leads the works may insist. */
test("the village: the professor of the southern road", async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  let builder = false;
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch({ timeout: 150_000 });
    await r.fulfill({ response: res, json: { ...(await res.json()), chests: [], builder } });
  });
  const roads = page.locator(".vg-lb", { hasText: "La route du sud" });
  const saule = page.getByRole("region", { name: "Le professeur Saule" });
  await page.goto("/village");
  await roads.first().dispatchEvent("click", undefined, { timeout: 120_000 });
  await expect(saule).toContainText("Halte", { timeout: 90_000 });
  await expect(saule.getByRole("button", { name: "Aller vers la route du sud" })).toHaveCount(0);
  await saule.getByRole("button", { name: "Suite" }).click();
  await saule.getByRole("button", { name: "Suite" }).click();
  await saule.getByRole("button", { name: "Suivre le professeur" }).click();
  // Up the avenue, round the square, then into the Agora: one may stop listening at any time.
  await saule.getByRole("button", { name: "D'accord" }).click({ timeout: 120_000 });
  await expect(saule).toContainText("Le panneau de la place", { timeout: 150_000 });
  await saule.getByRole("button", { name: "Passer la visite" }).click();
  await expect(saule).toHaveCount(0);

  builder = true;
  await fromTheSquare(page);
  await roads.last().dispatchEvent("click", undefined, { timeout: 120_000 });
  await saule.getByRole("button", { name: "Aller vers la route du sud" }).click({ timeout: 90_000 });
  await page.getByRole("button", { name: "Lire la pancarte" }).click({ timeout: 150_000 });
  await expect(page.getByRole("heading", { name: "La route du sud" })).toBeVisible();
  await expect(saule).toHaveCount(0);
});

/** East of the village, for those who may see it: a tower one climbs floor after floor, and finds again where it was left. */
test("the village: the tower of the east", { tag: "@v1" }, async ({ page }) => {
  test.setTimeout(600_000);
  await sql("delete from club_setting where key = 'village.east'");
  await sql(`delete from village_tower where member_id = ${ME}`);
  await setRole("admin");
  // Everybody is stopped by the same aura; only some may go all the same.
  const upToTheAura = async () => {
    await fromTheSquare(page);
    await page.locator(".vg-lb", { hasText: "La forêt de l'est" }).first().dispatchEvent("click", undefined, { timeout: 120_000 });
    await expect(page.getByRole("heading", { name: "Une aura maléfique" })).toBeVisible({ timeout: 90_000 });
    // Dressed as the tower, though nothing of the tower is loaded yet.
    await expect(page.locator(".vg-panel")).toHaveCSS("background-color", "rgb(29, 26, 43)");
  };
  const dare = page.getByRole("button", { name: "Y aller quand même" });
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, json: { ...(await res.json()), east: { way: "shut", plaque: "" } } });
  });
  await upToTheAura();
  await expect(dare).toHaveCount(0);
  await page.unroute("**/api/village");

  // Its keeper: an admin, and no other after them.
  await page.goto("/");
  const logo = page.getByRole("link", { name: /LE CLHUB/ }).first();
  for (let i = 0; i < 3; i++) await logo.click();
  await page.locator('input[name="code"]').fill("e2e-admin-code");
  await page.getByRole("button", { name: "Entrer" }).click();
  await page.waitForURL("**/admin");
  await page.goto("/admin/village/tour");
  await page.getByRole("button", { name: "Devenir le gardien de la tour" }).click();
  await page.getByLabel(/La plaque, devant la porte/).fill("D'après un jeu du club.");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("C'est enregistré")).toBeVisible();
  const toGate = async () => {
    await upToTheAura();
    await dare.click();
    await page.locator(".vg-lb", { hasText: "La tour" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  };
  await toGate();
  // The whole way to the tower is walked first.
  await page.getByRole("radio", { name: /Ysolde/ }).click({ timeout: 200_000 });
  await page.getByRole("button", { name: /Monter librement/ }).click();
  const tower = page.locator(".tw");
  await expect(tower).toContainText("Étage 1", { timeout: 90_000 });
  await tower.getByRole("button", { name: /Bâton de feu/ }).click();
  // One moment after the other, then it is my turn again, or the chest opens.
  await expect(tower).toHaveAttribute("data-busy", "true");
  await expect(tower).not.toHaveAttribute("data-busy", "true", { timeout: 90_000 });
  await tower.getByRole("button", { name: /Redescendre/ }).click();
  await expect(tower).toHaveCount(0, { timeout: 60_000 });
  await expect.poll(async () => (await sql(`select run->>'hero' as hero from village_tower where member_id = ${ME}`))[0]?.hero, { timeout: 30_000 }).toBe("ysolde");
  await page.locator(".vg-lb", { hasText: "La tour" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await page.getByRole("button", { name: /Reprendre à l'étage 1/ }).click({ timeout: 90_000 });
  await expect(tower).toContainText("Étage 1", { timeout: 90_000 });

  // For another admin, that page doesn't exist; and for a member who isn't invited, nothing answers from the tower.
  await sql("update club_setting set value = jsonb_set(value, '{keeper}', '\"00000000-0000-4000-8000-000000000000\"') where key = 'village.east'");
  await page.goto("/admin/village/tour");
  await expect(page.getByRole("button", { name: "Devenir le gardien de la tour" })).toHaveCount(0);
  await expect(page.getByLabel(/La plaque/)).toHaveCount(0);
  await setRole("member");
  expect((await page.request.get("/api/village/tour")).status()).toBe(404);
  await setRole("admin");
});

/** In the museum: through the founders' wing, then something hung on the wall, looked at, talked about, taken down. */
test("the village: the museum", { tag: "@v4" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.setViewportSize({ width: 375, height: 740 });
  const title = `Le dessin ${Date.now() % 10_000}`;
  await sql(`insert into club_setting (key, value) select 'village.founders', jsonb_build_array(jsonb_build_object('id', id, 'seat', 0, 'totem', 5, 'motto', null)) from member where id = ${ME}`);
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, json: { ...(await res.json()), chests: [], builder: false } });
  });
  await page.goto("/village");
  await page.getByRole("button", { name: "Personnaliser" }).waitFor({ timeout: 120_000 });
  await page.locator(".vg-lb", { hasText: "L'Agora" }).dispatchEvent("click");
  await page.getByRole("button", { name: "Entrer dans l'Agora" }).click({ timeout: 150_000 });
  // On the way: a wing that is still being built; for the others, only its sign.
  await page.locator(".vg-lb", { hasText: "L'aile verte" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await expect(page.locator(".vg-sign")).toContainText("En construction");
  await page.getByRole("button", { name: "Fermer le panneau" }).click();
  // Its founder walks past it, into an empty temple.
  await page.locator(".vg-lb", { hasText: "L'aile du Renard" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await page.locator(".vg-lb", { hasText: "Les plans" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await expect(page.getByText(/C'est ton aile/)).toBeVisible({ timeout: 150_000 });
  await page.getByRole("button", { name: "Fermer le panneau" }).click();
  await page.locator(".vg-lb", { hasText: "Retour à l'Agora" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await page.locator(".vg-lb", { hasText: "Le musée" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await page.locator(".vg-lb.vg-plate").dispatchEvent("click", undefined, { timeout: 90_000 });
  await expect(page.locator(".vg-ancestor canvas")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Écrire ma devise" }).click();
  await page.getByLabel("Ta devise").fill("Toujours gourmands");
  await page.getByRole("button", { name: "Graver sur la plaque" }).click();
  await expect(page.getByLabel("Panneau du village").getByText("« Toujours gourmands »")).toBeVisible();
  await page.getByRole("button", { name: "Fermer le panneau" }).click();
  // On the plate under the painting too, there on the wall.
  await expect(page.locator(".vg-lb.vg-plate")).toContainText("« Toujours gourmands »");
  // The sign of each way out: back to the Agora by one end, to the rooms by the other.
  await expect(page.locator(".vg-out", { hasText: "Retour à l'Agora" })).toHaveCount(1);
  await page.locator(".vg-out", { hasText: "Vers les salles" }).dispatchEvent("click");
  // The corridor of the halls: six doorways side by side, two of them still being built.
  await expect(page.locator(".vg-plate.vg-cut")).toHaveText(["Origins", "Minecraft", "Dessins d'enfants", "Souvenirs", "En construction", "En construction"], { timeout: 90_000 });
  await page.locator(".vg-plate.vg-cut", { hasText: "Dessins d'enfants" }).dispatchEvent("click");
  await page.locator(".vg-lb", { hasText: "À nos artistes" }).dispatchEvent("click", undefined, { timeout: 90_000 });
  await expect(page.getByText(/Les artistes de nos maisons/)).toBeVisible();
  await page.getByLabel("Panneau du village").getByRole("button", { name: "Accrocher un dessin" }).click();
  await expect(page.getByLabel("Où l'accrocher ?")).toHaveValue("dessins");
  await page.locator('input[type="file"]').first().setInputFiles("public/icons/icon-192.png");
  await page.getByLabel("Titre").fill(title);
  await page.getByRole("button", { name: "Accrocher au mur" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".vg-lb", { hasText: title })).toHaveCount(1);
  await page.getByLabel("Laisser un mot").fill("Bravo !");
  await page.getByRole("button", { name: "Laisser le mot" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Bravo !" })).toBeVisible();

  // Its own address leads straight in front of it.
  const id = (await (await page.request.get("/api/village/musee")).json()).find((w: { title: string }) => w.title === title).id;
  await page.goto(`/village?cadre=${id}`);
  await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 120_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Décrocher" }).click();
  await page.getByRole("button", { name: "Décrocher le cadre" }).click();
  await expect(page.locator(".vg-lb", { hasText: title })).toHaveCount(0);
  await expect(page.locator(".vg-lb", { hasText: "Accrocher un dessin" })).toHaveCount(1);
  // And back to the corridor.
  await page.locator(".vg-out", { hasText: "Retour au couloir" }).dispatchEvent("click");
  await expect(page.locator(".vg-plate.vg-cut")).toHaveCount(6, { timeout: 90_000 });
  // On foot, with the arrows, up to the next hall.
  // A few steps at a time: held down, a slow machine would walk past the door between two looks.
  await expect(async () => {
    await page.keyboard.press("ArrowRight", { delay: 250 });
    await expect(page.getByRole("button", { name: /Entrer dans « Souvenirs »/ })).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 90_000, intervals: [0] });
});

/** My plot and my rooms: added, turned, put away, undone, and all there the next time. */
test("the village: decorating my home", { tag: "@v4" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.goto("/village");
  const start = page.getByRole("button", { name: "Personnaliser" });
  await start.click({ timeout: 120_000 });
  await page.getByRole("button", { name: "Le jardin" }).click();
  const tray = page.getByRole("complementary", { name: "Décorer" });
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const shelf = (name: string | RegExp) => tray.getByRole("tab", { name }).click();
  const bubble = (name: string) => page.getByRole("group", { name, exact: true });

  await press("Autres réglages");
  await press("Libre");
  await page.keyboard.press("Escape");
  await press("Banc");
  await expect(bubble("Banc")).toBeVisible();
  await press("Tourner");
  await press("Plus de gestes");
  await press("Le même en plus");
  await press("Retirer");
  await expect(bubble("Banc")).toHaveCount(0);
  await press("Annuler");
  await shelf("La maison");
  await press("Avec un étage");
  await shelf(/À gagner/);
  await expect(tray.getByRole("button", { name: /^Dindon.*à gagner/ })).toBeVisible();

  await press("Dedans");
  await tray.getByRole("tab", { name: "Salon" }).click();
  // The whole house at once, then a tiled room from the picture, and a wall one goes along.
  await shelf("Peinture");
  await press("Bleu");
  await press("Peindre toute la maison");
  await press("Le sol");
  await press("Carrelage : Damier noir et blanc");
  await page.waitForTimeout(1500);
  await page.mouse.click(640, 300);
  await press("Les murs");
  await press("Bout par bout");
  await press("Framboise");
  await page.mouse.move(560, 120);
  await page.mouse.down();
  await page.mouse.move(800, 230, { steps: 14 });
  await page.mouse.up();
  await page.screenshot({ path: "test-results/peinture.png" });
  await page.setViewportSize({ width: 375, height: 740 });
  await page.screenshot({ path: "test-results/peinture-tel.png" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await tray.getByRole("tab", { name: "Salon" }).click();
  await press("Piano");
  await expect(bubble("Piano")).toBeVisible();
  await press("Rétro");
  await press("Canapé");
  await expect(bubble("Canapé")).toBeVisible();
  await press("Style");
  await press("Campagne");
  // A few strokes across the floor: walls go up wherever there is one more to build.
  await press("Revenir aux objets");
  await shelf("Murs");
  await page.waitForTimeout(1500);
  for (const y of [210, 260, 310]) {
    await page.mouse.move(640, y);
    await page.mouse.down();
    await page.mouse.move(740, y + 58, { steps: 12 });
    await page.mouse.up();
  }
  await expect(tray.getByRole("button", { name: "Remettre les murs du début" })).toBeVisible();
  await page.screenshot({ path: "test-results/murs.png" });
  // A window comes where its wall is touched. No two houses have the same plan here: the whole room is gone over.
  await shelf("Fenêtres");
  await page.waitForTimeout(1500);
  const again = tray.getByRole("button", { name: "Remettre les fenêtres du début" });
  for (let n = 0; n < 63 && !(await again.isVisible()); n++) {
    await page.mouse.click(340 + (n % 9) * 75, 90 + Math.floor(n / 9) * 40);
    await page.waitForTimeout(250);
  }
  await expect(again).toBeVisible();
  await page.screenshot({ path: "test-results/fenetres.png" });
  await press("Terminer");
  await expect(start).toBeVisible();

  const kept = async () => (await sql(`select house from village_home where house is not null and (member_id = ${ME} or household_id in (select household_id from household_member where member_id = ${ME}))`))[0]?.house;
  await expect.poll(async () => (await kept())?.items.some((o: { k: string }) => o.k === "piano")).toBe(true);
  await expect.poll(async () => (await kept()).items.some((o: { k: string; s?: number }) => o.k === "canape" && o.s === 3)).toBe(true);
  expect((await kept()).lv).toBe(2);
  expect((await kept()).rooms.every((r: { w: number }) => r.w === 4)).toBe(true);
  expect((await kept()).rooms.some((r: { f: number; fs?: string }) => r.f === 17 || r.fs?.includes("h"))).toBe(true);
  expect((await kept()).rooms.some((r: { ws?: string }) => r.ws?.includes("i"))).toBe(true);
  expect((await kept()).yard.some((o: { k: string; r: number }) => o.k === "banc" && o.r === 0.5)).toBe(true);
  expect((await kept()).walls.length + (await kept()).gaps.length).toBeGreaterThan(0);
  expect((await kept()).rooms.some((r: { wn?: string }) => /[-0-4]/.test(r.wn ?? ""))).toBe(true);

  // The server can't be reached, then the page is loaded again: what was done comes back, and is saved.
  const poufs = async () => (await kept()).items.filter((o: { k: string }) => o.k === "pouf").length;
  const before = await poufs();
  await page.route("**/api/village/maison", (route) => route.abort());
  await start.click();
  await page.getByRole("button", { name: "La maison" }).click();
  await tray.getByRole("tab", { name: "Salon" }).click();
  await press("Pouf");
  await expect(page.getByText("Pas encore enregistré")).toBeVisible();
  expect(await poufs()).toBe(before);
  await page.unroute("**/api/village/maison");
  await page.goto("/village");
  await expect(page.getByText("la revoilà")).toBeVisible({ timeout: 120_000 });
  await expect.poll(poufs).toBe(before + 1);
});

/** A staircase, then a floor above: furnished, put away only once one has been told, and climbed on foot. */
test("the village: the floor above", { tag: "@v1" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.goto("/village");
  await page.getByRole("button", { name: "Personnaliser" }).click({ timeout: 120_000 });
  await page.getByRole("button", { name: "La maison" }).click();
  const tray = page.getByRole("complementary", { name: "Décorer" });
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  const shelf = (name: string) => tray.getByRole("tab", { name, exact: true }).click();
  const kept = async () => {
    const v = await (await page.request.get("/api/village")).json();
    return v.homes.find((o: { members: string[] }) => o.members.includes(v.me)).house;
  };
  const kinds = (items: { k: string }[] = []) => items.map((o) => o.k);
  const above = async () => kinds((await kept()).top?.items);

  await press("Autres réglages");
  await press("Tout ranger dedans");
  await shelf("Étage");
  const storey = tray.getByRole("button", { name: "Ajouter un étage" });
  if (await storey.isVisible()) await storey.click();
  await press("Escalier");
  await expect(page.getByRole("group", { name: "Escalier", exact: true })).toBeVisible();
  await press("Décorer l'étage");
  await shelf("Salon");
  await press("Pouf");
  await expect.poll(above).toEqual(["tremie", "pouf"]);
  await page.screenshot({ path: "test-results/etage.png" });
  await page.setViewportSize({ width: 375, height: 740 });
  await page.screenshot({ path: "test-results/etage-tel.png" });
  await page.setViewportSize({ width: 1280, height: 720 });

  // Without the staircase, nobody goes up any more: said first, done only then, and undone.
  await press("Rez-de-chaussée");
  const clear = async () => {
    await press("Autres réglages");
    await press("Tout ranger dedans");
  };
  await clear();
  const told = page.getByRole("alertdialog", { name: "Ranger l'étage" });
  await expect(told).toContainText("Le meuble de l'étage ira dans « À placer », et reviendra là-haut avec l'escalier.");
  await page.screenshot({ path: "test-results/etage-ranger.png" });
  await told.getByRole("button", { name: "Garder l'étage" }).click();
  await expect(told).toHaveCount(0);
  expect(await above()).toEqual(["tremie", "pouf"]);
  await clear();
  await told.getByRole("button", { name: "Ranger l'étage" }).click();
  await expect.poll(async () => (await kept()).store.some((o: { k: string; u?: number }) => o.k === "pouf" && o.u === 1)).toBe(true);
  expect(await above()).not.toContain("pouf");
  await press("Annuler");
  await expect.poll(above).toEqual(["tremie", "pouf"]);
  await press("Terminer");

  const label = (name: string) => page.locator(".vg-lb", { hasText: name });
  await label("À l'étage").dispatchEvent("click");
  await expect(label("En bas")).toBeVisible({ timeout: 60_000 });
  await label("En bas").dispatchEvent("click");
  await expect(label("À l'étage")).toBeVisible({ timeout: 60_000 });
});

/** A cat and a fish of my own, adopted and never placed like a chair; and the view led by the mouse. */
test("the village: my animals, and the mouse that looks around", async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.goto("/village");
  await page.getByRole("button", { name: "Personnaliser" }).click({ timeout: 120_000 });
  await page.getByRole("button", { name: /^Le foyer/ }).click();
  const cats = page.getByRole("region", { name: "Les chats" });
  await cats.getByRole("button", { name: "Adopter un chat" }).click();
  await cats.getByLabel("Son nom").fill("Moka");
  await cats.getByLabel("Son nom").press("Enter");
  await cats.getByRole("button", { name: "Tigré" }).click();
  const fish = page.getByRole("region", { name: "Les poissons" });
  await fish.getByRole("button", { name: "Adopter un poisson" }).click();
  await expect(fish.getByRole("listitem")).toHaveCount(1);
  // Kept, with somewhere to swim; and nothing asks to be cleaned on the first day.
  const kept = async () => {
    const v = await (await page.request.get("/api/village")).json();
    const h = v.homes.find((o: { members: string[] }) => o.members.includes(v.me));
    return { cats: h.house.cats, fish: h.house.fish?.length, tank: h.house.items.some((o: { k: string }) => ["bocal", "aqua"].includes(o.k)), dirty: (v.thirsty[h.id] ?? []).filter((id: string) => /^(bocal|aqua)/.test(id)) };
  };
  await expect.poll(kept).toEqual({ cats: [{ n: "Moka", c: 4 }], fish: 1, tank: true, dirty: [] });
  await cats.getByRole("button", { name: "Retirer" }).click();
  await fish.getByRole("button", { name: "Retirer" }).click();
  await expect.poll(async () => (await kept()).cats).toEqual([]);
  await page.getByRole("button", { name: "Fermer le panneau" }).click();

  // On a computer, the mouse leads the view, until it is given back.
  const looks = page.getByRole("button", { name: "Caméra à la souris" });
  // Watched from before the click: it only stays a few seconds, less than a slow machine takes to look.
  await Promise.all([page.getByText(/avance avec Z Q S D/).waitFor({ timeout: 60_000 }), looks.click()]);
  await expect(looks).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("c");
  await expect(looks).toHaveAttribute("aria-pressed", "false");
});

/** A bare house, the chest at its door, everything placed at once; then a word on the cork board. On a phone. */
test("the village: my chest and the cork board", { tag: "@v4" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.setViewportSize({ width: 375, height: 740 });
  const here = async () => {
    const { me, homes, chests, notes } = await (await page.request.get("/api/village")).json();
    return { home: homes.find((h: { members: string[] }) => h.members.includes(me)), chests, notes };
  };
  const before = await here();
  expect(before.home.house.yard).toEqual([]);
  expect(before.chests[0].id).toBe("bienvenue");

  await page.goto("/village?coffre=1");
  await page.getByRole("button", { name: "Ouvrir le coffre" }).click({ timeout: 120_000 });
  await expect(page.getByRole("list", { name: "Dans le coffre" })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Tout installer pour moi" }).click();
  await expect(page.getByText("Tout est installé")).toBeVisible();
  await expect.poll(async () => (await here()).home.house.yard.length).toBeGreaterThan(0);
  const after = await here();
  expect(after.chests).toEqual([]);
  expect(after.home.house.items.length).toBeGreaterThan(before.home.house.items.length + 5);

  await page.goto(`/village?chez=${after.home.id}&mot=1`);
  await page.getByLabel("Laisser un mot").fill("Coucou !", { timeout: 120_000 });
  await page.getByRole("button", { name: "Épingler" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Coucou !" })).toBeVisible();
  expect((await here()).notes[after.home.id]).toEqual([0]);
  await page.getByRole("button", { name: "Décrocher" }).click();
  await page.getByRole("button", { name: "Décrocher le mot" }).click();
  await expect(page.getByText("Aucun mot pour l'instant.")).toBeVisible();

  // The new plants would like some water: one drop less once it is given.
  const dry = async () => (await (await page.request.get("/api/village")).json()).thirsty[after.home.id]?.length ?? 0;
  const thirst = await dry();
  expect(thirst).toBeGreaterThan(0);
  // Chance at its worst: the villager soon goes about their own business, but not with the can in their hand.
  await page.addInitScript(() => {
    Math.random = () => 0.01;
  });
  await page.goto(`/village?chez=${after.home.id}`);
  await page.getByRole("button", { name: /^Arroser/ }).first().dispatchEvent("click", undefined, { timeout: 120_000 });
  await expect.poll(dry, { timeout: 150_000 }).toBe(thirst - 1);

  // A bed by the door: one lies down on it, jumps on it, and gets up.
  const [x, y] = entryOf(after.home.house);
  await sql(`update village_home set house = jsonb_set(house, '{items}', $1), rev = rev + 1 where member_id = ${ME} or household_id in (select household_id from household_member where member_id = ${ME})`, [
    JSON.stringify([{ k: "lit", x, y: y - (ROOM - 3), r: 0, c: 2 }]),
  ]);
  // In a page of its own: with chance frozen as above, two copies of React take each other's name, and its buttons are dead.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // One village at a time: without a graphics card, two of them starve each other.
  await page.goto("about:blank");
  const bed = await page.context().newPage();
  await bed.setViewportSize({ width: 375, height: 740 });
  await bed.goto(`/village?chez=${after.home.id}`);
  const doing = (name: string) => bed.getByRole("button", { name, exact: true });
  // Its bed is touched, just above me and to the right whatever the plan of the house: one goes and lies down on it.
  // (At the door, what is offered is to go out: the bed only came by chance, once the villager had been left alone.)
  await doing("Sortir au village").first().waitFor({ timeout: 120_000 });
  // The leaves of the arrival still take the first touch; by the next one, the villager has gone for a walk.
  await expect(bed.locator(".vg-door")).toHaveCount(0, { timeout: 60_000 });
  const jump = doing("Sauter sur le lit");
  await expect(async () => {
    if (!(await jump.isVisible())) await bed.mouse.click(280, 343);
    // Once there: a slow machine takes its time to walk to the bed.
    await expect(jump).toBeVisible({ timeout: 40_000 });
  }).toPass({ timeout: 150_000 });
  await jump.click();
  await expect(bed.getByText(/^(Youhou !|Boing !|Encore plus haut !)$/)).toBeVisible({ timeout: 90_000 });
  if (process.env.SHOTS) await bed.screenshot({ path: `${process.env.SHOTS}/lit.png` });
  await doing("Me lever").click();
  await expect(doing("M'allonger")).toBeVisible();
  await bed.close();
});

/** Two of us at the same time: what one says to all reaches the other at once, wherever they are, and each sees where the other really stands. */
test("the village: at the same time as someone else", async ({ page, browser, baseURL }) => {
  test.setTimeout(240_000);
  await setRole("admin");
  const [neighbour] = await sql("insert into \"user\" (id, name, email, email_verified) values ($1, 'Voisine Essai', $2, true) returning id", [randomUUID(), NEXT_DOOR]);
  await sql("insert into member (user_id, role) values ($1, 'admin')", [neighbour!.id]);
  const other = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const friend = await other.newPage();
  await friend.goto("/sign-in");
  await friend.getByLabel("Ton adresse mail").fill(NEXT_DOOR);
  await friend.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await expect(friend.getByText("Vérifie ta boîte mail")).toBeVisible();
  await friend.goto(await waitForLoggedUrl(`Magic link for ${NEXT_DOOR}:`));
  await friend.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
  await friend.goto("/recos");

  const line = `Qui est là ? ${Date.now() % 10_000}`;
  // The first time takes this server a while: not what is looked at here.
  await page.request.get("/api/village/visage/personne");
  await page.goto("/village");
  await page.getByRole("button", { name: "Dire quelque chose" }).click({ timeout: 120_000 });
  await page.getByLabel(/au-dessus de ta tête/).fill(line);
  await page.getByRole("button", { name: "Afficher la bulle" }).click();
  // It goes by at the top of their page; a touch opens all that was said, and there one answers.
  const passing = friend.getByRole("button", { name: line });
  await expect(passing).toBeVisible({ timeout: 15_000 });
  await passing.click();
  const talk = friend.getByRole("dialog", { name: "La discussion du village" });
  const first = talk.getByRole("listitem").filter({ hasText: line });
  await expect(first).toBeVisible();
  // With the head of whoever says it: drawn by their page, it follows, and it is really there.
  await expect.poll(() => first.locator("img").evaluate((i: HTMLImageElement) => i.naturalWidth, undefined, { timeout: 1000 }).catch(() => 0), { timeout: 20_000 }).toBe(96);
  if (process.env.SHOTS) await friend.screenshot({ path: `${process.env.SHOTS}/discussion.png` });
  await talk.getByLabel("Ta phrase, pour tout le village").fill("J'arrive !");
  await talk.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("button", { name: /J'arrive !/ })).toBeVisible({ timeout: 5000 });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/passe.png` });
  // Under the field where one writes, all of it, for whoever was away.
  await page.getByRole("button", { name: "Dire quelque chose" }).click();
  const past = page.getByRole("list", { name: "Ce qui s'est dit depuis ton arrivée" });
  await expect(past.getByRole("listitem")).toHaveCount(2);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/historique.png` });
  await talk.getByRole("button", { name: "Supprimer « J'arrive ! » pour tout le monde" }).click();
  await expect(past.getByRole("listitem")).toHaveCount(1);
  await expect(talk.getByText("J'arrive !")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /J'arrive !/ })).toHaveCount(0, { timeout: 5000 });

  // Their villager, told by their own page: here with me in the streets, then gone into the woods.
  const stands = (spot: object | null) =>
    friend.evaluate(async (spot) => {
      const w = window as unknown as { key?: string };
      w.key ??= ((await (await fetch("/api/direct?once=1")).json()) as { key: string }).key;
      return (await fetch("/api/village/ici", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: w.key, spot }) })).ok;
    }, spot);
  const name = page.locator(".vg-nm", { hasText: "Voisine Essai" });
  expect(await stands({ s: "village", x: 21, y: 27, a: 0, up: 0, pose: null })).toBe(true);
  await expect(name).toHaveCount(1);
  await stands({ s: "bois", x: 1, y: 1, a: 0, up: 0, pose: null });
  await expect(name).toHaveCount(0, { timeout: 5000 });
  await stands({ s: "village", x: 21, y: 28, a: 0, up: 0, pose: null });
  await expect(name).toHaveCount(1, { timeout: 5000 });
  await stands(null);
  if (process.env.SHOTS) {
    // What goes by, once my head is known.
    await friend.keyboard.press("Escape");
    await page.request.post("/api/village/paroles", { data: { text: "On joue à quoi ce soir ?" } });
    await friend.waitForTimeout(1500);
    await friend.screenshot({ path: `${process.env.SHOTS}/recos.png` });
  }
  await other.close();
});

/** Someone waves while I play: a bubble at the top, the game goes on, and it goes away. */
test("the village: a wave received during a game", async ({ page }) => {
  let waves: unknown[] = [];
  await page.route("**/api/presence", async (route) => {
    const response = await route.fetch();
    const hears = route.request().postDataJSON()?.hears;
    await route.fulfill({ response, json: { ...(await response.json()), waves: hears ? waves : [] } });
    if (hears) waves = [];
  });
  await page.goto("/jeux/salon/sudoku");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  waves = [{ id: "w1", from: "00000000-0000-4000-8000-000000000000", name: "Léa", image: null, portrait: null, reply: false }];
  await expect(page.getByText("Léa te fait coucou")).toBeVisible({ timeout: 25_000 });
  await expect(page.getByRole("button", { name: "Répondre coucou" })).toBeVisible();
  await expect(page).toHaveURL(/sudoku/);
  await expect(page.getByText("Léa te fait coucou")).toHaveCount(0, { timeout: 15_000 });

  // Words for me alone, and my answer from where I am, to the one who spoke.
  let answer: unknown;
  await page.route("**/api/village/paroles", async (route) => {
    answer = route.request().postDataJSON();
    await route.fulfill({ json: { voices: {}, sent: "now" } });
  });
  waves = [{ id: "w2", from: "00000000-0000-4000-8000-000000000000", name: "Léa", image: null, portrait: null, reply: true, text: "Tu me rejoins à la mare ?" }];
  await expect(page.getByText("Tu me rejoins à la mare ?")).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Répondre", exact: true }).click();
  await page.getByLabel("Ta réponse à Léa").fill("J'arrive !");
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("Message envoyé à Léa")).toBeVisible();
  await expect(page.getByText("Tu me rejoins à la mare ?")).toHaveCount(0);
  expect(answer).toEqual({ text: "J'arrive !", to: "00000000-0000-4000-8000-000000000000" });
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

/** What I came across, and my day on my own profile. */
test("the village: my album and my birthday", async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }).slice(5);
  await page.goto("/membres/moi/modifier");
  await page.getByLabel("Jour de ton anniversaire").selectOption(String(Number(day.slice(3))));
  await page.getByLabel("Mois de ton anniversaire").selectOption(String(Number(day.slice(0, 2))));
  await page.getByRole("button", { name: "Enregistrer", exact: true }).first().click();
  await expect.poll(async () => (await sql(`select birthday from member where id = ${ME}`))[0]?.birthday).toBe(day);
  const seen = await (await page.request.get("/api/village")).json();
  expect(seen.birthdays).toContain(seen.me);

  await sql(`insert into village_souvenir (member_id, souvenir) values (${ME}, 'plume')`);
  await page.route("**/api/village", async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, json: { ...(await res.json()), builder: false } });
  });
  await page.goto("/village");
  await page.getByRole("button", { name: "Ouvrir l'inventaire" }).click({ timeout: 120_000 });
  await page.getByRole("button", { name: "Tes patins" }).click();
  await expect(page.getByText("Quand la mare est gelée")).toBeVisible();
  // « Signaler un défaut ici »: the place and the camera go with it, and one comes back where one was.
  await page.getByRole("button", { name: "Signaler un défaut ici" }).click();
  await expect(page).toHaveURL(/\/signaler\?page=%2Fvillage%3Fvue%3D\w+(%2C-?[\d.]+){5}$/);
  await page.getByLabel("Ce qui s'est passé").fill("Un toit clignote quand je tourne.");
  await page.getByRole("button", { name: "Envoyer le signalement" }).click();
  await expect(page.getByText("Merci, c'est envoyé ✓")).toBeVisible();
  await page.getByRole("link", { name: "← Revenir au village" }).click();
  await page.getByRole("button", { name: "Ouvrir l'inventaire" }).click({ timeout: 120_000 });
  await page.getByRole("button", { name: "Ton album de souvenirs" }).click();
  const album = page.getByRole("listitem");
  await expect(album.filter({ hasText: "Une plume de fuyard" })).toBeVisible();
  await expect(album.filter({ hasText: "un bonhomme attend des bras" })).toBeVisible();
  // The letter M opens the bubble to speak, and the road west ends at the Lost Woods, open to everyone.
  await page.getByRole("button", { name: "Fermer" }).first().click();
  await page.keyboard.press("m");
  await expect(page.getByRole("button", { name: "Fermer" }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".vg-lb", { hasText: "Les Bois perdus" }).dispatchEvent("click", undefined, { timeout: 150_000 });
  const enter = page.getByRole("button", { name: "Entrer dans les Bois perdus" });
  await enter.waitFor({ timeout: 150_000 });
  // Whoever goes in by the trees meets the mist, and finds the way in again.
  const mist = page.locator(".vg-mist");
  await expect(async () => {
    await page.keyboard.down("ArrowDown");
    await page.waitForTimeout(2500);
    await page.keyboard.up("ArrowDown");
    await page.keyboard.down("ArrowLeft");
    await expect(mist).toBeVisible({ timeout: 6000 });
  }).toPass({ timeout: 120_000 });
  // Stopped by a trunk: a step aside, and on to the left.
  let aside = 0;
  await expect(async () => {
    if (aside) await page.keyboard.press(aside % 2 ? "ArrowUp" : "ArrowDown", { delay: 900 });
    aside++;
    await expect(enter).toBeVisible({ timeout: 25_000 });
  }).toPass({ timeout: 150_000 });
  await page.keyboard.up("ArrowLeft");
  await expect(mist).toBeHidden({ timeout: 30_000 });
});

/** The square before the Agora: into the bar by its door, a game from its table and back to the same place; and the bicycle. */
test("the village: the bar of the square, and a bicycle", { tag: "@v2" }, async ({ page }) => {
  test.setTimeout(420_000);
  await setRole("admin");
  await page.goto("/village");
  await page.locator(".vg-lb", { hasText: "Le bar à jeux" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Entrer dans le bar à jeux" }).click({ timeout: 150_000 });
  // Touched from the door, one walks there first; then it opens.
  const mark = (n: string) => page.locator("button.vg-lb.vg-use").and(page.getByRole("button", { name: n }));
  const choice = (n: string) => page.locator(".vg-hud").getByRole("button", { name: n });
  await mark("Commander à boire").dispatchEvent("click", undefined, { timeout: 60_000 });
  await choice("Commander à boire").click({ timeout: 60_000 });
  await expect(page.locator(".vg-bub", { hasText: "«" })).toBeVisible();
  await mark("Jouer à la borne d'arcade").dispatchEvent("click");
  await choice("Jouer à la borne d'arcade").click({ timeout: 60_000 });
  const panel = page.getByRole("complementary", { name: "Panneau du village" });
  await panel.getByRole("link", { name: "Jouer sur la borne" }).click();
  await page.waitForURL("**/jeux/arcade");
  // Back to the village: at the bar, where one left it.
  await page.goBack();
  await expect(mark("Commander à boire")).toBeAttached({ timeout: 120_000 });
  await page.getByRole("button", { name: "Sortir au village" }).first().dispatchEvent("click");

  // The park, just next to it: one of the three bicycles, for everybody.
  await page.locator("button.vg-lb", { hasText: /^Le parc$/ }).dispatchEvent("click", undefined, { timeout: 90_000 });
  const bike = page.getByRole("button", { name: "Prendre un vélo" });
  await bike.click({ timeout: 90_000 });
  const back = page.getByRole("button", { name: "Rendre le vélo" }).first();
  await back.click();
  await expect(bike).toBeVisible();
  await expect(page.getByRole("button", { name: "Rendre le vélo" })).toHaveCount(0);
});

/** The children's park: up the ladder of the tree house, and down along the wire. */
test("the village: the children's park", { tag: "@v4" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.goto("/village");
  await page.locator("button.vg-lb", { hasText: "Le parc des enfants" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  const choice = (n: string) => page.locator(".vg-hud").getByRole("button", { name: n });
  await choice("Monter à la cabane").click({ timeout: 120_000 });
  await expect(choice("Redescendre par l'échelle")).toBeVisible({ timeout: 60_000 });
  await choice("Descendre en tyrolienne").click();
  await expect(choice("Descendre en tyrolienne")).toHaveCount(0);
  // Back on the grass, one walks about again.
  await expect(choice("Redescendre par l'échelle")).toHaveCount(0, { timeout: 60_000 });
  await page.locator("button.vg-lb", { hasText: "Le parc des enfants" }).dispatchEvent("click");
  await expect(choice("Monter à la cabane")).toBeVisible({ timeout: 90_000 });
});

/** I get on; someone reading the recos is told, joins me in the wagon, and gets off. I go all the way round. */
test("the village: the little train", { tag: "@v3" }, async ({ page, browser, baseURL }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  const [neighbour] = await sql("insert into \"user\" (id, name, email, email_verified) values ($1, 'Voisine Essai', $2, true) returning id", [randomUUID(), NEXT_DOOR]);
  await sql("insert into member (user_id, role) values ($1, 'admin')", [neighbour!.id]);
  const other = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const friend = await other.newPage();
  await friend.goto("/sign-in");
  await friend.getByLabel("Ton adresse mail").fill(NEXT_DOOR);
  await friend.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await expect(friend.getByText("Vérifie ta boîte mail")).toBeVisible();
  await friend.goto(await waitForLoggedUrl(`Magic link for ${NEXT_DOOR}:`));
  await friend.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
  // The first village takes this server a while: not what is looked at here.
  await friend.goto("/village");
  await expect(friend.getByRole("button", { name: "Dire quelque chose" })).toBeVisible({ timeout: 120_000 });
  await friend.goto("/recos");

  const shot = (p: Page, name: string) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : null);
  await page.goto("/village");
  await page.locator("button.vg-lb", { hasText: "La gare d'Illumis" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  const choice = page.locator(".vg-hud").getByRole("button", { name: "Monter dans le petit train" });
  await choice.click({ timeout: 120_000 });
  const says = page.getByRole("region", { name: "Le professeur Saule" });
  await expect(says).toContainText("Départ dans");

  // Wherever they are in the club: the ticket, and they are in the wagon.
  await expect(friend.getByText("Le petit train va partir !")).toBeVisible({ timeout: 10_000 });
  await shot(friend, "train-appel");
  await friend.getByRole("button", { name: "Monter à bord" }).click();
  await expect(friend).toHaveURL(/\/village$/, { timeout: 60_000 });
  await expect(page.locator(".vg-nm", { hasText: "Voisine Essai" })).toHaveCount(1, { timeout: 15_000 });
  await shot(page, "train-quai");
  await friend.getByRole("button", { name: "Descendre du train" }).click({ timeout: 120_000 });
  await expect(friend.getByRole("button", { name: "Descendre du train" })).toHaveCount(0, { timeout: 15_000 });
  // Closing a whole village can take this machine a minute: the ride doesn't wait.
  const gone = other.close();

  // The ride goes on without them; at the end, my ticket, and the platform again.
  await shot(page, "train-tour");
  await expect(says).toContainText("Terminus", { timeout: 120_000 });
  await expect(page.getByText("Un billet poinçonné")).toBeVisible();
  await shot(page, "train-retour");
  await expect(choice).toBeVisible({ timeout: 60_000 });
  expect(await sql(`select 1 from village_souvenir where member_id = ${ME} and souvenir = 'billet'`)).toHaveLength(1);
  await gone;
});

/** The pond: a bottle thrown, written again and taken back; then a rod, whatever comes up, until the neighbour's bottle does. */
test("the village: fishing at the pond", { tag: "@v2" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  const [neighbour] = await sql("insert into \"user\" (id, name, email, email_verified) values ($1, 'Voisin Pêche', $2, true) returning id", [randomUUID(), NEXT_DOOR]);
  const [author] = await sql("insert into member (user_id, role) values ($1, 'admin') returning id", [neighbour!.id]);
  await sql("insert into village_member (member_id, raised_at) values ($1, now())", [author!.id]);
  await sql("insert into village_bottle (by_member, text) values ($1, 'Bonjour de l''autre rive')", [author!.id]);
  const shot = (name: string) => (process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : null);

  await page.goto("/village");
  await page.locator("button.vg-lb", { hasText: /La mare|La patinoire/ }).dispatchEvent("click", undefined, { timeout: 120_000 });
  const choice = (n: string) => page.locator(".vg-hud").getByRole("button", { name: n });
  await choice("Les bouteilles à la mer").click({ timeout: 120_000 });
  const panel = page.getByRole("complementary", { name: "Panneau du village" });
  await panel.getByRole("button", { name: "Écrire un mot" }).click();
  await panel.getByLabel("Ton mot, pour qui le trouvera").fill("Un mot pour toi");
  await panel.getByLabel("Signer de mon prénom").uncheck();
  await panel.getByRole("button", { name: "Jeter la bouteille à l'eau" }).click();
  await expect(panel.getByText("Un mot pour toi")).toBeVisible();
  await expect(panel.getByText("Elle flotte encore")).toBeVisible();
  await panel.getByRole("button", { name: "Modifier le mot" }).click();
  await panel.getByLabel("Ton mot", { exact: true }).fill("Un autre mot");
  await panel.getByRole("button", { name: "Enregistrer le mot" }).click();
  await expect(panel.getByText("Un autre mot")).toBeVisible();
  await shot("peche-bouteilles");
  await panel.getByRole("button", { name: "Reprendre", exact: true }).click();
  await panel.getByRole("button", { name: "Reprendre la bouteille" }).click();
  await expect(panel.getByText("Un autre mot")).toHaveCount(0);
  await page.getByRole("button", { name: "Fermer le panneau" }).click();

  // A few fish at most, given back one after the other.
  await choice("Pêcher").click();
  await expect(choice("Ranger la canne")).toBeVisible({ timeout: 60_000 });
  const word = panel.getByRole("heading", { name: "Un mot dans la bouteille" });
  const back = page.locator(".vg-talk").getByRole("button", { name: /Le remettre à l'eau|Rendre ça à la mare/ });
  await expect(async () => {
    if (await back.isVisible()) await back.click();
    else if (await choice("Ferrer !").isVisible()) await choice("Ferrer !").dispatchEvent("click");
    await expect(word).toBeVisible({ timeout: 400 });
  }).toPass({ timeout: 240_000, intervals: [200] });
  await expect(panel.getByText("Bonjour de l'autre rive")).toBeVisible();
  await panel.getByRole("button", { name: "Répondre" }).click();
  await panel.getByLabel("Ta réponse").fill("Bonjour à toi");
  await panel.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(panel.getByRole("button", { name: "Modifier ma réponse" })).toBeVisible();
  await shot("peche-mot");
  expect(await sql("select payload from notification where member_id = $1 and kind = 'village.bottle'", [author!.id])).toHaveLength(1);
  await panel.getByRole("button", { name: "Remettre la bouteille à l'eau" }).click();
  await choice("Ranger la canne").click({ timeout: 30_000 });
  await expect(choice("Pêcher")).toBeVisible({ timeout: 30_000 });
});

/** The concert of Saturday evenings, tried by an admin on any day: the band plays, one listens, and its poster tells the programme. */
test("the village: the concert of the park", { tag: "@v1" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  // What the admins try it with, any day of the week.
  await page.goto("/village?essai=concert");
  const choice = (n: string) => page.locator(".vg-hud").getByRole("button", { name: n });
  await choice("Écouter le concert").click({ timeout: 150_000 });
  await expect(choice("Couper la musique")).toBeVisible({ timeout: 30_000 });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/concert.png` });
  await choice("Couper la musique").click();
  await expect(choice("Écouter le concert")).toBeVisible({ timeout: 30_000 });
  // Its poster, to the left of the bandstand once the view has settled: a touch on it is enough.
  const poster = page.getByRole("region", { name: "L'affiche du kiosque" });
  await expect(async () => {
    await page.locator("canvas.vg-canvas").click({ position: { x: 420, y: 285 } });
    await expect(poster).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 60_000 });
  await expect(poster).toContainText("Ce soir, jusqu'à minuit : l'orchestre de la forêt joue");
  await poster.getByRole("button", { name: "Je reste écouter" }).click();
  await expect(poster).toHaveCount(0);
});

/** The laboratory of the station: its board, its notebook page after page; and one is still there after leaving and coming back. */
test("the village: the laboratory", { tag: "@v2" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.goto("/village");
  await page.locator("button.vg-lb", { hasText: "La gare d'Illumis" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  const mark = (n: string) => page.locator("button.vg-lb.vg-use").and(page.getByRole("button", { name: n }));
  const choice = (n: string) => page.locator(".vg-hud").getByRole("button", { name: n });
  await choice("Entrer dans le laboratoire").click({ timeout: 150_000 });
  await mark("Lire le tableau noir").dispatchEvent("click", undefined, { timeout: 90_000 });
  const board = page.getByRole("region", { name: "Le tableau du professeur" });
  await choice("Lire le tableau noir").click({ timeout: 60_000 });
  await expect(board).toContainText("Trois espèces");
  await board.getByRole("button", { name: "Lire la suite" }).click();
  await expect(board).toContainText("Le Moussu");
  await board.getByRole("button", { name: "Refermer" }).click();
  await expect(board).toHaveCount(0);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/labo.png` });

  await page.goto("/");
  await page.goto("/village");
  await expect(mark("Lire le tableau noir")).toBeAttached({ timeout: 150_000 });
  await page.getByRole("button", { name: "Sortir au village" }).first().dispatchEvent("click");
  await expect(choice("Entrer dans le laboratoire")).toBeVisible({ timeout: 90_000 });
});

/** L'Atelier: a tool at its counter, then the hut of what is given away, up to its page. */
test("the village: L'Atelier", { tag: "@v3" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.goto("/village");
  await page.locator(".vg-lb", { hasText: "L'Atelier" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Entrer dans l'atelier" }).click({ timeout: 150_000 });
  const mark = (n: string) => page.locator("button.vg-lb.vg-use").and(page.getByRole("button", { name: n }));
  const choice = (n: string) => page.locator(".vg-hud").getByRole("button", { name: n });
  await mark("Demander un outil").dispatchEvent("click", undefined, { timeout: 60_000 });
  await choice("Demander un outil").click({ timeout: 60_000 });
  await expect(page.locator(".vg-bub", { hasText: /marteau|clé|tournevis|pinceau|lampe|mètre/ })).toBeVisible();
  await mark("Fouiller dans la cabane à dons").dispatchEvent("click");
  await choice("Fouiller dans la cabane à dons").click({ timeout: 60_000 });
  await page.getByRole("complementary", { name: "Panneau du village" }).getByRole("link", { name: "Aller aux cabanes à dons" }).click();
  await page.waitForURL("**/dons");
});

/** A garden gnome: painted at L'Atelier, fired, put in my garden, painted again there too, then let go. */
test("the village: a garden gnome", { tag: "@v4" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  const mark = page.locator("button.vg-lb.vg-use").and(page.getByRole("button", { name: "Fabriquer un nain de jardin" }));
  const open = async () => {
    await fromTheSquare(page);
    await page.locator(".vg-lb", { hasText: "L'Atelier" }).dispatchEvent("click", undefined, { timeout: 120_000 });
    await page.getByRole("button", { name: "Entrer dans l'atelier" }).click({ timeout: 150_000 });
    await mark.dispatchEvent("click", undefined, { timeout: 150_000 });
    await page.locator(".vg-hud").getByRole("button", { name: "Fabriquer un nain de jardin" }).click({ timeout: 60_000 });
  };
  const bench = page.getByRole("complementary", { name: "Panneau du village" });
  /** The hats of those in my garden, once saved. */
  const hats = async () => ((await sql(`select house from village_home where member_id = ${ME}`))[0]?.house?.yard ?? []).filter((o: { k: string }) => o.k === "nain").map((o: { n: string }) => o.n[0]);
  await open();
  // Held in one hand, as most will.
  await page.setViewportSize({ width: 390, height: 780 });
  await bench.getByRole("button", { name: "Casserole" }).click();
  await bench.getByLabel("Son nom").fill("Nain d'essai");
  await bench.getByRole("tab", { name: "Pose" }).click();
  await bench.getByRole("button", { name: "Un ukulélé" }).click();
  await expect(bench.getByRole("img", { name: "Aperçu du nain" })).toBeVisible({ timeout: 60_000 });
  await bench.getByRole("button", { name: "Passer au four" }).click();
  await expect(bench.getByRole("heading", { name: "Nain d'essai sort du four !" })).toBeVisible({ timeout: 60_000 });
  await bench.getByRole("button", { name: "Le poser dans mon jardin" }).click();
  const drawer = page.getByRole("complementary", { name: "Décorer" });
  await drawer.getByRole("tab", { name: "Nains de jardin" }).click({ timeout: 60_000 });
  await drawer.getByRole("button", { name: "Nain d'essai" }).click();
  await page.getByRole("button", { name: "Terminer" }).click();
  await expect.poll(hats, { timeout: 60_000 }).toEqual(["5", "5"]);

  await page.setViewportSize({ width: 1280, height: 720 });
  await open();
  await bench.getByRole("button", { name: "Le repeindre" }).click();
  await bench.getByRole("button", { name: "Champignon" }).click();
  await bench.getByRole("button", { name: "Garder ces couleurs" }).click();
  await expect.poll(hats, { timeout: 60_000 }).toEqual(["4", "4"]);
  await bench.getByRole("button", { name: "M'en séparer" }).click();
  await page.getByRole("button", { name: "Lui dire adieu" }).click();
  await expect.poll(hats, { timeout: 60_000 }).toEqual([]);
  expect(await sql(`select id from village_gnome where member_id = ${ME}`)).toEqual([]);
});

/** The garden: something to pick, then to sow and water in the same bed. */
test("the village: the garden everybody shares", { tag: "@v3" }, async ({ page }) => {
  test.setTimeout(480_000);
  await sql(`insert into village_crop (bed, kind, sown_by, sown_on) select bed, 'radis', ${ME}, current_date - 30 from generate_series(0, 7) bed`);
  await setRole("admin");
  await page.goto("/village");
  await page.locator("button.vg-lb", { hasText: "Le potager" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Cueillir les radis" }).click({ timeout: 150_000 });
  await expect.poll(async () => (await sql(`select kind from village_crop where picked_at is not null`)).length, { timeout: 60_000 }).toBe(1);
  await page.getByRole("button", { name: "Semer ici" }).click({ timeout: 60_000 });
  await page.getByRole("complementary", { name: "Panneau du village" }).getByRole("button", { name: /^Radis/ }).click();
  await page.getByRole("button", { name: "Arroser les radis" }).click({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Regarder pousser les radis" })).toBeVisible({ timeout: 60_000 });
});

/** The corridor of the wing of Sekhmet: a woman of the club hangs a portrait and suggests a moment; whoever chooses puts one under a veil. */
test("the village: the end of the corridor", { tag: "@v2" }, async ({ page }) => {
  test.setTimeout(420_000);
  await setRole("admin");
  const clean = async () => {
    await sql("delete from march_picture");
    await sql("delete from march_idea");
    await sql("delete from woman_portrait");
    await sql("delete from club_setting where key in ('village.women', 'village.founders')");
  };
  await clean();
  await sql(`insert into club_setting (key, value) select 'village.women', jsonb_build_array(id) from member where id = ${ME}`);
  const panel = page.getByRole("complementary", { name: "Panneau du village" });
  await page.goto("/village?voile=1");
  await panel.getByLabel("La femme ou l'évènement").fill("La grève", { timeout: 180_000 });
  await panel.getByRole("button", { name: "Proposer ce moment" }).click();
  await expect(panel.getByRole("listitem").filter({ hasText: "La grève" })).toBeVisible();
  await panel.getByRole("button", { name: "Fermer le panneau" }).click();

  // At the end, no portrait yet: hers is the first.
  await expect(async () => {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(500);
    await page.keyboard.up("ArrowUp");
    await page.getByRole("button", { name: "Regarder le dernier cadre" }).click({ timeout: 1500 });
  }).toPass({ timeout: 120_000 });
  await panel.getByRole("button", { name: "Accrocher le portrait d'une femme de ma vie" }).click();
  await panel.locator("input[type=file]").setInputFiles("public/village/aile/curie.webp");
  await panel.getByLabel("Son prénom").fill("Rose");
  await panel.getByLabel(/Quelques mots/).fill("Elle répare tout.");
  await panel.getByRole("button", { name: "Accrocher son portrait" }).click();
  await expect(panel.getByRole("img", { name: "Portrait de Rose" })).toBeVisible({ timeout: 60_000 });
  await expect(panel.getByText("Elle répare tout.")).toBeVisible();
  await panel.getByRole("button", { name: "Décrocher" }).click();
  await panel.getByRole("button", { name: "Décrocher le portrait" }).click();
  await expect(panel.getByRole("heading", { name: "Le dernier cadre" })).toBeVisible();

  // The founder of this wing sees what was suggested, and chooses.
  await sql(`insert into club_setting (key, value) select 'village.founders', jsonb_build_array(jsonb_build_object('id', id, 'seat', 3, 'totem', 13, 'motto', null)) from member where id = ${ME}`);
  await page.goto("/village?voile=1");
  await panel.getByRole("listitem").filter({ hasText: "La grève" }).getByRole("button", { name: "Le mettre sous ce voile" }).click({ timeout: 180_000 });
  await expect(panel.getByText("Il manque son image")).toBeVisible();
  await panel.locator("input[type=file]").setInputFiles("public/village/aile/vote.webp");
  await panel.getByRole("button", { name: "Mettre cette image sous le voile" }).click();
  await expect(panel.getByRole("img", { name: "La grève" })).toBeVisible({ timeout: 60_000 });
  await clean();
});

/** What was picked waits for the rest in the pot, by the straw hut; with six baskets it is a soup, that one sits down to eat. */
test("the village: the pot and the straw hut", { tag: "@v1" }, async ({ page }) => {
  test.setTimeout(480_000);
  await sql(`insert into village_crop (bed, kind, sown_by, sown_on, picked_by, picked_at) values (0, 'radis', ${ME}, current_date - 30, ${ME}, now())`);
  await setRole("admin");
  await page.goto("/village");
  await page.locator("button.vg-lb", { hasText: "La paillote" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Regarder dans la marmite" }).click({ timeout: 150_000 });
  const panel = page.getByRole("complementary", { name: "Panneau du village" });
  await expect(panel.getByRole("listitem")).toHaveText(["Radis"]);
  await expect(panel).toContainText("encore 5 paniers");

  await sql(`insert into village_crop (bed, kind, sown_by, sown_on, picked_by, picked_at) select n, 'carotte', ${ME}, current_date - 30, ${ME}, now() from generate_series(1, 5) n`);
  await page.reload();
  await page.locator("button.vg-lb", { hasText: "La paillote" }).dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Prendre un bol de soupe" }).click({ timeout: 150_000 });
  await page.getByRole("button", { name: "Me lever" }).click({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Manger ma soupe ici" })).toBeVisible({ timeout: 30_000 });
});

/** A goat to oneself. */
test("the village: my goat", { tag: "@v2" }, async ({ page }) => {
  test.setTimeout(480_000);
  await setRole("admin");
  await page.goto("/village");
  const label = (n: string) => page.locator(".vg-lb", { hasText: n });
  const panel = page.getByRole("complementary", { name: "Panneau du village" });
  await label("Le parc à chèvres").dispatchEvent("click", undefined, { timeout: 120_000 });
  await page.getByRole("button", { name: "Parrainer une chèvre" }).click({ timeout: 150_000 });
  await panel.getByRole("button", { name: "Parrainer une chèvre" }).click();
  await panel.getByLabel("Son nom").fill("Biquette");
  await panel.getByRole("button", { name: "Enroulées" }).click();
  await panel.getByRole("button", { name: "Parrainer cette chèvre" }).click();
  await expect(panel.getByText("La bêtise du jour")).toBeVisible();
  await panel.getByRole("button", { name: "Aller voir Biquette" }).click();
  await panel.getByRole("button", { name: "Ne plus la parrainer" }).click();
  await panel.getByRole("button", { name: "La laisser repartir" }).click();
  await expect(panel.getByRole("button", { name: "Parrainer une chèvre" })).toBeVisible();
});

/**
 * What a picture of each place may cost at most: strokes, and thousands of triangles. A phone draws some sixty strokes at its
 * ease; the village, the largest of them, is allowed a little more. Something new makes one of these overflow? It has to be
 * made lighter, or welded with the rest (engine/weld.js, engine/quarters.js), before anybody plays with it: these figures
 * only go up knowingly, after a walk on a phone.
 */
const BUDGET: Record<string, [strokes: number, triangles: number]> = {
  village: [180, 480],
  agora: [50, 185],
  home: [35, 70],
  "salle:the": [42, 140],
  "salle:bar": [57, 95],
  "salle:atelier": [32, 115],
  "salle:labo": [44, 80],
  sud: [20, 375],
  est: [18, 500],
  "musee:-6": [42, 40],
};
test("the village: each place keeps to its budget", { tag: "@v4" }, async ({ page }) => {
  test.setTimeout(600_000);
  await setRole("admin");
  // A village as full as the club: the houses are most of what there is to draw.
  for (let i = 0; i < 12; i++) {
    const id = randomUUID();
    await sql("insert into \"user\" (id, name, email, email_verified) values ($1, $2, $3, true)", [id, `Voisin ${i}`, `budget${i}@village.test`]);
    await sql("with m as (insert into member (user_id, role) values ($1, 'member') returning id) insert into village_member (member_id, raised_at) select id, now() from m", [id]);
  }
  type Cost = { place: string; strokes: number; triangles: number };
  const cost = () => page.evaluate(() => (document.querySelector("canvas.vg-canvas") as (HTMLCanvasElement & { cost?: Cost }) | null)?.cost ?? null);
  const found: Record<string, [number, number]> = {};
  let home = "";
  for (const place of Object.keys(BUDGET)) {
    const s = place === "home" ? `home:${home}` : place;
    // Leaving writes down where one was: only then is another place written over it.
    await page.goto("about:blank");
    await page.waitForTimeout(500);
    await sql(`update village_member set last_spot = $1 where member_id = ${ME}`, [place === "village" ? null : JSON.stringify({ s, x: 9, y: 9, a: 0, up: 0, pose: null })]);
    await page.goto("/village");
    await expect.poll(async () => (await cost())?.place, { timeout: 120_000 }).toBe(s);
    // A few pictures: the lightest is the place itself, without what passes by.
    const seen: Cost[] = [];
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(500);
      seen.push((await cost())!);
    }
    found[place] = [Math.min(...seen.map((c) => c.strokes)), Math.round(Math.min(...seen.map((c) => c.triangles)) / 1000)];
    if (place === "village") home = ((await sql(`select id from village_home where member_id = ${ME}`)) as { id: string }[])[0]!.id;
  }
  console.log("village budget", JSON.stringify(found));
  // All of them at once, so that one sees everything that overflows.
  expect(Object.entries(found).filter(([k, [strokes, triangles]]) => strokes > BUDGET[k]![0] || triangles > BUDGET[k]![1])).toEqual([]);
});
