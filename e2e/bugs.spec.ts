import { test, expect } from "@playwright/test";
import { Client } from "pg";

/** « Signaler un bug »: profile menu › Paramètres, the page one came from already noted, the report sent. */
test("a member reports a bug from the page they're on", async ({ page }) => {
  await page.goto("/jouer");
  await page.getByRole("button", { expanded: false }).filter({ hasText: /e2e/i }).first().click();
  await page.getByRole("link", { name: "Paramètres" }).click();
  await expect(page).toHaveURL(/\/settings\?depuis=%2Fjouer$/);
  await page.getByRole("link", { name: /Signaler un bug/ }).click();
  await expect(page).toHaveURL(/\/signaler\?page=%2Fjouer$/);
  await expect(page.getByLabel("La page concernée")).toHaveValue("/jouer");
  await page.getByLabel("Ce qui s'est passé").fill("Le bouton ne répond pas quand je touche « Lancer ».");
  await page.getByRole("button", { name: "Envoyer le signalement" }).click();
  await expect(page.getByText("Merci, c'est envoyé ✓")).toBeVisible();
});

test("the admin sorts the reports out and copies them for Claude", async ({ page, context }) => {
  // The e2e member becomes an admin, then unlocks with the test server's own code.
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e" });
  await db.connect();
  await db.query("update member set role = 'admin' where id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)");
  await db.end();
  await page.goto("/signaler?page=/jeux/loups");
  await page.getByLabel("Ce qui s'est passé").fill("La partie ne se lance pas à 9 joueurs.");
  await page.getByRole("button", { name: "Envoyer le signalement" }).click();
  await expect(page.getByText("Merci, c'est envoyé ✓")).toBeVisible();

  await page.goto("/");
  const logo = page.getByRole("link", { name: /LE CLHUB/ }).first();
  for (let i = 0; i < 3; i++) await logo.click();
  await page.locator('input[name="code"]').fill("e2e-admin-code");
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page.locator('input[name="code"]')).toHaveCount(0, { timeout: 15_000 });
  await page.goto("/admin/bugs");
  await expect(page.getByRole("heading", { name: "Signalements", exact: true })).toBeVisible();
  await expect(page.getByText("La partie ne se lance pas à 9 joueurs.")).toBeVisible();
  await expect(page.getByLabel("Prévenu par mail et par notification")).toContainText(/e2e/i);
  await page.getByLabel("Verdict").first().selectOption({ label: "Bug confirmé" });
  await page.getByRole("button", { name: "Enregistrer le verdict" }).first().click();
  await expect(page.getByRole("button", { name: "Enregistré ✓" }).first()).toBeVisible();
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "📋 Copier pour Claude" }).click();
  await expect(page.getByText(/Copié : colle-le/)).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("La partie ne se lance pas à 9 joueurs.");
  // In admin mode, the header's menus open above the admin banner (a click checks nothing covers them).
  await page.getByRole("button", { expanded: false }).filter({ hasText: /e2e/i }).first().click();
  await page.getByRole("link", { name: "Paramètres" }).click({ trial: true, timeout: 5000 });
  await page.keyboard.press("Escape");
  await page.mouse.click(5, 400);
  // « Voir comme un membre »: no admin page any more, then back without the code.
  await page.getByRole("button", { name: "Voir comme un membre" }).click();
  await expect(page.getByText("👁 Vue membre")).toBeVisible();
  await page.goto("/admin/bugs");
  await expect(page).not.toHaveURL(/\/admin/);
  await page.getByRole("button", { name: "Revenir en mode admin" }).click();
  await expect(page.getByText("🛡️ Mode admin actif")).toBeVisible();
  // The admin's home: the figures, then the pages in their families; the Objets page holds the dons and the export.
  await page.goto("/admin");
  for (const family of ["Le CLHUB", "Communiquer", "Données"]) await expect(page.getByRole("heading", { name: family, exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Envoyer une notification/ })).toBeVisible();
  await expect(page.getByText(/membres?$/).first()).toBeVisible();
  await page.goto("/admin/objets");
  await expect(page.getByRole("link", { name: "Catégories des dons" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Exporter la bibliothèque/ })).toBeVisible();
  await page.goto("/admin/bugs");
  await expect(page.getByRole("heading", { name: "Signalements", exact: true })).toBeVisible();
  // The arcade's figures render, for every game and for the difficulty curves.
  await page.goto("/admin/arcade");
  await expect(page.getByRole("heading", { name: "La borne d'arcade en chiffres" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Un service à l'Espiègle" })).toBeVisible();
  await page.goto("/admin/arcade?jeu=buffet");
  await expect(page.getByRole("heading", { name: /La courbe de difficulté : Un service à l'Espiègle/ })).toBeVisible();
  await page.goto("/admin/bugs");
  // The admin hears of it on the home page too.
  await page.goto("/");
  await expect(page.getByText(/🐞 .* signale un bug sur \/jeux\/loups/).first()).toBeVisible();

  // The club's books, as a CSV, from the admin page.
  const csv = await page.request.get("/api/admin/livres");
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain("id;rayon;titre;auteur;annee;isbn;genres");

  // « Envoyer une annonce »: the village's text ready, Joyeux Noël one click away, its preview, a test to oneself (logged, not mailed, here).
  await page.goto("/admin/annonce");
  await expect(page.getByLabel("Objet du mail")).toHaveValue(/LE VILLAGE/);
  await page.getByRole("button", { name: "Joyeux Noël" }).click();
  await expect(page.getByLabel("Objet du mail")).toHaveValue(/Joyeux Noël du CLHUB/);
  await expect(page.getByText("Joyeux Noël !").last()).toBeVisible();
  await page.getByRole("button", { name: "M'envoyer un essai" }).click();
  await expect(page.getByText(/^Essai envoyé à /)).toBeVisible();
  // To everyone: started in the background, the admin told on the home page once it's done.
  await page.getByRole("button", { name: /^Envoyer (aux \d+ membres|à 1 membre)$/ }).click();
  await page.getByRole("button", { name: "Envoyer l'annonce" }).click();
  await expect(page.getByText(/^Envoi lancé à \d+ membre/)).toBeVisible();
  await expect(async () => {
    await page.goto("/");
    await expect(page.getByText(/📣 Annonce « 🎄 Joyeux Noël du CLHUB, avec quelques jeux dans les chaussons » envoyée : \d+ mail/).first()).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 30_000 });

  // As a notification only, to the members ticked: a few words on the home page (the test, to oneself).
  await page.goto("/admin/notification");
  await expect(page.getByLabel("Objet du mail")).toHaveCount(0);
  await page.getByLabel("Le message").fill("Soirée jeux vendredi chez Léa, ramenez vos dés !");
  await page.getByRole("button", { name: "M'envoyer un essai" }).click();
  await expect(page.getByText(/^Essai envoyé à toi, en notification/)).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("📣 Soirée jeux vendredi chez Léa, ramenez vos dés !").first()).toBeVisible();
});
