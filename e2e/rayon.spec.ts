import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/**
 * A book in the wrong rayon, on a fiche someone else made: whoever has it on their shelves puts it
 * right (« Rayon : BD »), without being able to change the rest of the fiche.
 */
test("a member moves someone else's fiche from novels to comics", async ({ page }) => {
  const stamp = Date.now();
  const title = `Autre-Monde e2e ${stamp}`;
  const { memberId: lea } = await createTestMember(`Léa ${stamp}`, `e2e-rayon-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const work = await db.query("insert into reco (shelf, title, creator, created_by_id) values ('roman', $1, 'Maxime Chattam', $2) returning id", [title, lea]);
  const id = work.rows[0].id as string;
  await db.query(`insert into shelf_entry (reco_id, member_id, status) select $1, m.id, 'lu' from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`, [id]);
  await db.end();

  await page.goto(`/recos/${id}`);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("link", { name: "Modifier la fiche" })).toHaveCount(0);
  const rayon = page.locator("#move-shelf");
  await expect(rayon).toHaveValue("roman");
  await rayon.selectOption("bd");
  await expect(rayon).toHaveValue("bd");
  await expect(rayon).toBeEnabled();
  // And to the other book shelves.
  await rayon.selectOption("manga");
  await expect(rayon).toHaveValue("manga");
  await expect(page.getByText("Manga", { exact: true }).first()).toBeVisible();
  await expect(rayon).toBeEnabled();
  await rayon.selectOption("bd");
  await expect(rayon).toHaveValue("bd");

  // On one's shelves too: in the « BD » rayon now.
  await page.goto("/bibliotheque");
  await page.getByRole("region", { name: "Vue d’ensemble" }).getByRole("button", { name: "Détails" }).click();
  await expect(page.getByRole("region", { name: "Vue d’ensemble" }).getByRole("button", { name: /\bBD \d/ })).toBeVisible();
});

/** Going through one's shelves, a book moved to another rayon from its sheet: closed, the shelves are where they were. */
test("moving a book from its sheet keeps one's place on the shelves", async ({ page }) => {
  const stamp = Date.now();
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id;
  for (let i = 0; i < 40; i++) {
    const r = await db.query("insert into reco (shelf, title, creator) values ('roman', $1, 'Auteur') returning id", [`Défilé ${stamp} n°${String(i).padStart(2, "0")}`]);
    await db.query("insert into shelf_entry (reco_id, member_id, status) values ($1, $2, 'lu')", [r.rows[0].id, me]);
  }
  await db.end();

  await page.goto(`/bibliotheque#affichage=couvertures&vue=lu&q=D%C3%A9fil%C3%A9+${stamp}`);
  const cover = page.getByRole("link", { name: new RegExp(`Défilé ${stamp} n°30`) });
  await cover.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(200);
  await cover.click();
  const sheet = page.getByRole("dialog").filter({ has: page.getByRole("heading", { level: 1 }) });
  await sheet.locator("#move-shelf").selectOption("bd");
  await expect(sheet.locator("#move-shelf")).toHaveValue("bd");
  await expect(sheet.locator("#move-shelf")).toBeEnabled();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before - 50);
  await expect(cover).toBeInViewport();
});

/** Genres: chosen on the fiche by one who has the work; then a filter on the shelves, and words the search knows. */
test("a member gives a book its genres and finds it by them", async ({ page }) => {
  const stamp = Date.now();
  const title = `Genres e2e ${stamp}`;
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const work = await db.query("insert into reco (shelf, title, creator) values ('roman', $1, 'Autrice') returning id", [title]);
  await db.query(`insert into shelf_entry (reco_id, member_id, status) select $1, m.id, 'lu' from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`, [work.rows[0].id]);
  await db.end();

  await page.goto(`/recos/${work.rows[0].id}`);
  const genres = page.getByRole("group", { name: "Genres" });
  await genres.getByRole("button", { name: "+ Ajouter des genres" }).click();
  await genres.getByRole("button", { name: "Fantasy" }).click();
  await genres.getByRole("button", { name: "Humour" }).click();
  await expect(genres.getByRole("button", { name: "Humour", pressed: true })).toBeVisible();
  await expect(genres.getByRole("status")).toHaveText("Enregistré ✓");
  await genres.getByRole("button", { name: "C'est bon" }).click();
  await expect(genres.getByText("Fantasy", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("group", { name: "Genres" }).getByText("Humour", { exact: true })).toBeVisible();

  // On the shelves: a « Fantasy » filter, and « fantasy » typed finds it.
  await page.goto(`/bibliotheque#affichage=couvertures&vue=lu`);
  await page.getByRole("button", { name: "Filtres" }).click();
  await page.getByRole("group", { name: "Les genres" }).getByRole("button", { name: /^Fantasy/ }).click();
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
  await page.getByRole("group", { name: "Les genres" }).getByRole("button", { name: /^Fantasy/ }).click();
  await page.getByLabel("Chercher dans la bibliothèque").fill(`fantasy ${stamp}`);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // The club's export is for the admin mode only.
  expect((await page.request.get("/api/admin/livres")).status()).toBe(404);
});

/** The covers' small copies: made on first request, kept, cached for good; a name from elsewhere is refused. */
test("a cover's small copy", async ({ page }) => {
  const { mkdirSync, existsSync, rmSync } = await import("node:fs");
  const sharp = (await import("sharp")).default;
  const name = `e2e-${Date.now()}.webp`;
  mkdirSync("public/uploads/recos", { recursive: true });
  await sharp({ create: { width: 600, height: 900, channels: 3, background: "#c0392b" } }).webp().toFile(`public/uploads/recos/${name}`);
  try {
    const res = await page.request.get(`/api/couverture/${name}`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/webp");
    expect(res.headers()["cache-control"]).toContain("immutable");
    expect((await sharp(await res.body()).metadata()).width).toBe(320);
    expect(existsSync(`public/uploads/recos/mini/${name}`)).toBe(true);
    expect((await page.request.get("/api/couverture/..%2F..%2Fpackage.json")).status()).toBe(404);
  } finally {
    rmSync(`public/uploads/recos/${name}`, { force: true });
    rmSync(`public/uploads/recos/mini/${name}`, { force: true });
  }
});

/** The bookcase by rayon: one shelf per rayon, a series' tomes side by side and in their order. */
test("the bookcase arranged by rayon", async ({ page }) => {
  const stamp = Date.now();
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id;
  for (const [shelf, title] of [["manga", `Rangé ${stamp}, tome 2`], ["manga", `Rangé ${stamp}, tome 1`], ["roman", `Roman rangé ${stamp}`]]) {
    const r = await db.query("insert into reco (shelf, title) values ($1, $2) returning id", [shelf, title]);
    await db.query("insert into shelf_entry (reco_id, member_id, status) values ($1, $2, 'lu')", [r.rows[0].id, me]);
  }
  await db.end();

  await page.goto("/bibliotheque");
  await page.getByLabel("Chercher dans la bibliothèque").fill(String(stamp));
  await expect(page.getByRole("region", { name: /^Finis, 3/ })).toBeVisible();
  await page.getByRole("button", { name: "Affichage" }).click();
  await page.getByRole("group", { name: "Ranger les étagères" }).getByRole("button", { name: "Par rayon" }).click();
  const manga = page.getByRole("region", { name: /^Manga, 2/ });
  await expect(manga).toBeVisible();
  await expect(page.getByRole("region", { name: /^Romans, 1/ })).toBeVisible();
  await expect(manga.getByRole("button").nth(0)).toHaveAccessibleName(/tome 1/);
  await expect(manga.getByRole("button").nth(1)).toHaveAccessibleName(/tome 2/);
  // Kept on this device.
  await page.reload();
  await page.getByRole("button", { name: "Affichage" }).click();
  await expect(page.getByRole("group", { name: "Ranger les étagères" }).getByRole("button", { name: "Par rayon", pressed: true })).toBeVisible();
});

/** The covers sorted: the latest added first, or A → Z — kept on this device. */
test("the covers sorted by addition or alphabetically", async ({ page }) => {
  const stamp = Date.now();
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id;
  for (const [title, day] of [[`Mouette ${stamp}`, "2026-01-02"], [`Abeille ${stamp}`, "2026-01-01"], [`Zèbre ${stamp}`, "2026-01-03"]]) {
    const r = await db.query("insert into reco (shelf, title) values ('roman', $1) returning id", [title]);
    await db.query("insert into shelf_entry (reco_id, member_id, status, created_at, updated_at) values ($1, $2, 'lu', $3, $3)", [r.rows[0].id, me, `${day}T12:00:00Z`]);
  }
  await db.end();

  await page.goto(`/bibliotheque#affichage=couvertures&vue=lu&q=${stamp}`);
  const titles = page.getByRole("listitem").getByRole("heading", { level: 3 });
  await expect(titles).toHaveText([`Zèbre ${stamp}`, `Mouette ${stamp}`, `Abeille ${stamp}`]);
  await page.getByRole("button", { name: "Affichage" }).click();
  await page.getByRole("group", { name: "Trier les couvertures" }).getByRole("button", { name: "De A à Z" }).click();
  await expect(titles).toHaveText([`Abeille ${stamp}`, `Mouette ${stamp}`, `Zèbre ${stamp}`]);
  await page.reload();
  await expect(titles).toHaveText([`Abeille ${stamp}`, `Mouette ${stamp}`, `Zèbre ${stamp}`]);
});
