import { test, expect } from "@playwright/test";
import { Client } from "pg";

/**
 * La Bibliothèque: a novel added by hand, finished, at home and lent, recommended in the same go;
 * then found on its shelf, its status changed from the fiche, and the reco taken back while the
 * work stays on the shelves.
 */
test("bibliothèque: add, lend, recommend, find it, change where one stands", async ({ page }) => {
  const title = `Le Roman e2e ${Date.now()}`;

  await page.goto("/bibliotheque/ajouter");
  await expect(page.getByRole("button", { name: "Scanner le code-barres" })).toBeVisible();
  await page.getByText("Romans", { exact: true }).click();
  await page.getByLabel("Le titre").fill(title);
  await page.getByLabel("Écrit par").fill("Camille Test");
  await page.getByRole("radio", { name: "3,5 étoiles" }).click();
  await expect(page.getByText("3,5 / 5")).toBeVisible();
  await page.getByRole("radio", { name: "4 étoiles" }).click();
  await page.getByLabel("Je l’ai chez moi").check();
  await expect(page.getByLabel(/Je veux bien le prêter/)).toBeChecked();
  await page.getByLabel("Je le recommande").check();
  await page.getByLabel("Pourquoi ? (facultatif)").fill("Court et marquant.");
  await page.getByRole("button", { name: "Ajouter à ma bibliothèque" }).click();

  await expect(page).toHaveURL(/\/recos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  // Added: the fiche as a page, not a sheet over the form.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lu", pressed: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dans la Prêtothèque ›" })).toBeVisible();
  await expect(page.getByText("Court et marquant.")).toBeVisible();
  const url = page.url();
  // In one's top 3 (straight in the database: the top may already be full of other tests' works).
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  await db.query("update reco_voice set is_top = true where reco_id = $1", [url.split("/").at(-1)]);
  // And a série in another top 3: shown on its own, turned to with the arrows.
  const serie = `La série e2e ${Date.now()}`;
  const s = await db.query("insert into reco (shelf, title) values ('serie', $1) returning id", [serie]);
  await db.query(`insert into reco_voice (reco_id, member_id, is_top) select $1, m.id, true from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`, [s.rows[0].id]);
  await db.end();

  // The bookcase, by default: its spine on « Finis »; touched, it comes out with its card.
  await page.goto("/bibliotheque");
  // The top 3 on top, face out, one rayon at a time: the arrows go from the romans to the séries.
  const top = page.getByRole("region", { name: /^Mon top 3, / });
  const turnTo = async (name: string) => {
    for (let i = 0; i < 8 && !(await top.getByRole("button", { name: new RegExp(name) }).count()); i++) await top.getByRole("button", { name: /^Top 3 suivant/ }).click();
  };
  await turnTo(title);
  await expect(top.getByRole("button", { name: new RegExp(title) })).toBeVisible();
  await expect(top.getByRole("button", { name: new RegExp(serie) })).toHaveCount(0);
  await turnTo(serie);
  await expect(top.getByRole("button", { name: new RegExp(serie) })).toBeVisible();
  await expect(top.getByRole("button", { name: new RegExp(title) })).toHaveCount(0);

  await page.getByLabel("Chercher dans la bibliothèque").fill(title);
  await expect(page.getByRole("region", { name: /^Finis, 1/ })).toBeVisible();
  await page.getByRole("region", { name: /^Finis, 1/ }).getByRole("button", { name: new RegExp(title) }).click();
  const card = page.getByRole("dialog", { name: title });
  await expect(card.getByRole("link", { name: "Ouvrir la fiche" })).toBeVisible();
  await card.getByRole("button", { name: "Remettre en place" }).click();
  await expect(card).toBeHidden();
  // Put back by a tap anywhere else, too.
  await page.getByRole("region", { name: /^Finis, 1/ }).getByRole("button", { name: new RegExp(title) }).click();
  await expect(card).toBeVisible();
  await page.getByRole("heading", { name: "Ma bibliothèque" }).click();
  await expect(card).toBeHidden();

  // At a glance, first: the figures, the rayons.
  const glance = page.getByRole("region", { name: "Vue d’ensemble" });
  await glance.getByRole("button", { name: "Détails" }).click();
  await expect(glance.getByRole("button", { name: /^\d+ lus?$/ })).toBeVisible();
  await expect(glance.getByRole("button", { name: /Romans/ })).toBeVisible();

  // The covers: « Finis », with its stars.
  await page.goto("/bibliotheque?vue=lu");
  await page.getByLabel("Chercher dans la bibliothèque").fill(title);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
  await expect(page.getByRole("img", { name: "4 sur 5" }).first()).toBeVisible();
  // Its fiche comes up in a sheet over the shelves: « Fermer », or a tap on the shelves, and there they are.
  const sheet = page.getByRole("dialog", { name: title });
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(sheet.getByRole("heading", { name: title })).toBeVisible();
  await expect(page).toHaveURL(/\/recos\/[0-9a-f-]{36}$/);
  // Its buttons work there as on the page.
  await sheet.getByRole("button", { name: "En cours" }).click();
  await expect(sheet.getByRole("button", { name: "En cours", pressed: true })).toBeVisible();
  await sheet.getByRole("button", { name: "Lu", exact: true }).click();
  await expect(sheet.getByRole("button", { name: "Lu", exact: true, pressed: true })).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/\/bibliotheque#.*vue=lu/);
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(sheet.getByRole("heading", { name: title })).toBeVisible();
  await page.mouse.click(20, 20);
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/\/bibliotheque#.*vue=lu/);
  // Reloaded, the fiche is a page of its own, and leads back to the Bibliothèque (not the recos).
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(sheet).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "← Ma bibliothèque" }).click();
  await expect(page).toHaveURL(/\/bibliotheque#.*vue=lu/);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // The Prêtothèque has it, in « Livres ».
  await page.goto("/pretotheque?category=livres");
  await expect(page.getByText(title).first()).toBeVisible();

  // Back on the fiche: « En cours » after all.
  await page.goto(url);
  await page.getByRole("button", { name: "En cours" }).click();
  await expect(page.getByRole("button", { name: "En cours", pressed: true })).toBeVisible();

  // The reco taken back: the work stays in the Bibliothèque.
  await page.getByRole("button", { name: "Retirer ma reco" }).click();
  await page.getByRole("button", { name: "Retirer ma reco" }).click();
  await expect(page).toHaveURL(/\/recos$/);
  await page.goto("/bibliotheque?vue=en-cours");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
});

/** Babelio's export: read in the browser, counted, imported quietly (nothing in the feed). */
test("bibliothèque: import a Babelio export", async ({ page }) => {
  const stamp = Date.now();
  const csv = [
    '"ISBN";"Titre";"Auteur";"Editeur";"Date de publication";"Date d`entrée dans Babelio";"Statut";"Note"',
    `"";"La BD e2e ${stamp}";"Testeur Camille";"Dupuis";"2018-04-06";"2026-11-30 20:27:31";"Lu";"4.5"`,
    `"";"Le roman e2e ${stamp}";"Essai Dominique";"Gallimard";"2020-01-01";"2026-11-21 12:01:10";"A lire";""`,
  ].join("\r\n");

  // Chosen again until the page answers: a file given before it is ready goes unnoticed.
  const choose = () =>
    expect(async () => {
      await page.locator('input[type="file"]').setInputFiles({ name: "babelio.csv", mimeType: "text/csv", buffer: Buffer.from(csv, "utf8") });
      await expect(page.getByRole("button", { name: "Importer les 2 livres" })).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });

  await page.goto("/bibliotheque/importer");
  await choose();
  await expect(page.getByText("2 livres", { exact: true })).toBeVisible();
  await expect(page.getByText("1 lu, 1 à lire")).toBeVisible();
  await page.getByRole("button", { name: "Importer les 2 livres" }).click();
  await expect(page.getByText("C’est fait : 2 livres dans ta bibliothèque.")).toBeVisible();

  await page.goto("/bibliotheque?vue=lu");
  await page.getByLabel("Chercher dans la bibliothèque").fill(`La BD e2e ${stamp}`);
  await expect(page.getByRole("link", { name: new RegExp(`La BD e2e ${stamp}`) })).toBeVisible();
  await expect(page.getByRole("img", { name: "4,5 sur 5" }).first()).toBeVisible();

  // Imported again: no twin.
  await page.goto("/bibliotheque/importer");
  await choose();
  await page.getByRole("button", { name: "Importer les 2 livres" }).click();
  await expect(page.getByText(/2 livres étaient déjà dans le club/)).toBeVisible();

  // Quiet: the feed doesn't list them.
  await page.goto("/");
  await expect(page.getByText(`La BD e2e ${stamp}`)).toHaveCount(0);
});

/** Going through one's collection: a long press on a cover says « Je l'ai » (and lends it), « Annuler » takes it back. */
test("bibliothèque: long press on a cover", async ({ page }) => {
  const stamp = Date.now();
  const title = `Appui long e2e ${stamp}`;
  const H = '"ISBN";"Titre";"Auteur";"Editeur";"Date de publication";"Date d`entrée dans Babelio";"Statut";"Note"';
  const csv = [H, `"";"${title}";"Nom Auteur";"Folio";"2000-01-01";"2026-11-02 10:00:00";"Lu";""`].join("\r\n");
  await page.goto("/bibliotheque/importer");
  await page.locator('input[type="file"]').setInputFiles({ name: "b.csv", mimeType: "text/csv", buffer: Buffer.from(csv, "utf8") });
  await page.getByRole("button", { name: /Importer le/ }).click();
  await page.getByText(/C’est fait/).waitFor();

  const tile = page.getByRole("link", { name: new RegExp(title) });
  const longPress = async () => {
    await expect(tile).toBeVisible();
    await tile.scrollIntoViewIfNeeded();
    const box = (await tile.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 40);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
  };
  const shelves = `/bibliotheque?affichage=couvertures&vue=lu&q=${stamp}`;

  // Pressed, then « Annuler »: nothing left, not even in the Prêtothèque.
  await page.goto(shelves);
  await longPress();
  await expect(page.getByRole("status").filter({ hasText: "✓ Chez toi, prêtable" })).toBeVisible();
  await expect(page).toHaveURL(/\/bibliotheque/);
  await expect(tile.getByText("Prêtable")).toBeVisible();
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(tile.getByText("Prêtable")).toBeHidden();
  await expect(async () => {
    await page.goto("/pretotheque?category=livres");
    await expect(page.getByText(title)).toHaveCount(0, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });

  // Pressed for good: lent quietly, in the Prêtothèque; pressed again, already there.
  await page.goto(shelves);
  await longPress();
  await expect(page.getByRole("status").filter({ hasText: "✓ Chez toi, prêtable" })).toBeVisible();
  await page.goto("/pretotheque?category=livres");
  await expect(page.getByText(title).first()).toBeVisible();
  await page.goto(shelves);
  await longPress();
  await expect(page.getByRole("status").filter({ hasText: "Déjà chez toi" })).toBeVisible();
});
