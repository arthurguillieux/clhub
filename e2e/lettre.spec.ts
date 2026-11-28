import { test, expect } from "@playwright/test";

/**
 * « Ma lettre au Père Noël » end to end: an organizer writes the letter, adds a gift and a cagnotte,
 * and sends the one link; someone of the family with no account opens the envelope, gives the gift
 * and promises a part; someone else sees who gives what but no amount, and can't go past the
 * cagnotte's total; the organizer sees it all. Who may take what, and the races, are tested against
 * the database in modules/lettre/data.
 */
test("lettre au père noël: letter, gifts, one link, the family gives and promises", async ({ page, browser, baseURL }) => {
  await page.goto("/jeux/lettre");
  await page.getByLabel("Prénom de l'enfant").fill("Ana");
  await page.getByRole("button", { name: "Créer la lettre" }).click();
  await expect(page).toHaveURL(/\/lettre\/[A-Z0-9]{6}\/panneau$/);
  await expect(page.getByRole("heading", { name: /Lettre au Père Noël d'Ana \d{4}/ })).toBeVisible();
  await expect(page.locator("main.santa-blanc")).toBeVisible();

  await page.getByLabel("Ce qu'Ana écrit au Père Noël").fill("Cher Père Noël, je voudrais une toupie.");
  await page.getByLabel("Pour envoyer sa part d'une cagnotte").fill("Par Wero au 06 00 00 00 00");
  await page.getByRole("button", { name: "Enregistrer la lettre" }).click();
  await expect(page.getByRole("button", { name: "Lettre enregistrée ✓" })).toBeVisible();

  await page.getByRole("button", { name: "➕ Ajouter un cadeau" }).click();
  await page.getByLabel("Le cadeau").fill("Toupie en bois");
  await page.getByLabel("Prix indicatif").fill("12");
  await page.getByLabel(/préférés d'Ana/).check();
  await page.getByRole("button", { name: "Ajouter le cadeau" }).click();
  await expect(page.getByText("Personne ne l'offre encore.")).toBeVisible();

  await page.getByRole("button", { name: "➕ Ajouter un cadeau" }).click();
  await page.getByLabel("Le cadeau").fill("Trottinette");
  await page.getByRole("radio", { name: /une cagnotte/ }).check();
  await page.getByLabel("Montant à réunir").fill("100");
  await page.getByRole("button", { name: "Ajouter le cadeau" }).click();
  await expect(page.getByText("0 € sur 100 €", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "💌 La lettre est prête : créer le lien" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Créer le lien" }).click();
  const link = await page.getByLabel("Lien de la lettre").inputValue();
  expect(link).toMatch(/\/lettre\/ouvrir\/[\w-]+$/);

  // Someone of the family, no account: the envelope first, then the gift and a part of the cagnotte.
  const firstContext = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const first = await firstContext.newPage();
  await first.goto(link);
  await first.getByRole("button", { name: "💌 Ouvrir la lettre" }).click();
  await expect(first.getByText("Cher Père Noël, je voudrais une toupie.")).toBeVisible();
  const toupie = first.locator("article", { hasText: "Toupie en bois" }).last();
  await toupie.getByRole("button", { name: "🎁 Je l'offre" }).click();
  await first.getByRole("dialog").getByLabel("Votre prénom").fill("Inès");
  await first.getByRole("dialog").getByRole("button", { name: "Je l'offre" }).click();
  await expect(toupie.getByText("C'est vous qui l'offrez")).toBeVisible();
  const scooter = first.locator("article", { hasText: "Trottinette" }).last();
  await scooter.getByRole("button", { name: "💶 Je participe" }).click();
  await expect(first.getByRole("dialog").getByLabel("Votre prénom")).toHaveValue("Inès");
  await first.getByRole("dialog").getByLabel("Votre part").fill("60");
  await first.getByRole("dialog").getByRole("button", { name: /Je promets 60/ }).click();
  await expect(first.getByText("Ce que vous offrez")).toBeVisible();
  await expect(first.getByText("Pour envoyer votre part")).toBeVisible();
  await firstContext.close();

  // Someone else: who gives what, no amount, and no way past the total.
  const otherContext = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const other = await otherContext.newPage();
  await other.goto(link);
  await other.getByRole("button", { name: "💌 Ouvrir la lettre" }).click();
  await expect(other.locator("article", { hasText: "Toupie en bois" }).last()).toContainText("Offert par Inès");
  const pot = other.locator("article", { hasText: "Trottinette" }).last();
  await expect(pot).toContainText("60 € sur 100 €");
  await expect(pot).toContainText("Avec la participation d'Inès");
  await pot.getByRole("button", { name: "💶 Je participe" }).click();
  await other.getByRole("dialog").getByLabel("Votre prénom").fill("Hugo");
  await other.getByRole("dialog").getByLabel("Votre part").fill("50");
  await other.getByRole("dialog").getByRole("button", { name: /Je promets/ }).click();
  await expect(other.getByRole("dialog").getByRole("alert")).toContainText("Il ne manque plus que 40");
  await otherContext.close();

  // The organizer sees every name and amount.
  await page.reload();
  await expect(page.getByText("Offert par Inès")).toBeVisible();
  await expect(page.locator("li", { hasText: "Trottinette" })).toContainText("60 €");
});

/**
 * « Confier la lettre »: a member gives an organizer's link to someone outside the club, who fills
 * the letter in without an account — and sees nothing of the club (no members, no settings). The
 * member sees the link opened, then takes it back: the link leads nowhere.
 */
test("lettre au père noël: entrusted to someone outside the club, then taken back", async ({ page, browser, baseURL }) => {
  await page.goto("/jeux/lettre");
  await page.getByLabel("Prénom de l'enfant").fill("Lou");
  await page.getByRole("button", { name: "Créer la lettre" }).click();
  await expect(page).toHaveURL(/\/lettre\/[A-Z0-9]{6}\/panneau$/);
  const panel = page.url();
  await page.locator("summary", { hasText: "Réglages" }).click();
  await page.getByLabel("Prénom de la personne à qui tu confies la lettre").fill("Léa");
  await page.getByRole("button", { name: "Créer son lien" }).click();
  const link = await page.getByLabel("Lien d'organisation de Léa").inputValue();
  expect(link).toMatch(/\/lettre\/organiser\/[\w-]{30,}$/);
  await expect(page.getByText("lien pas encore ouvert")).toBeVisible();

  // Léa, no account: she writes the letter and adds a gift; nothing of the club's organization.
  const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const lea = await ctx.newPage();
  await lea.goto(link);
  await expect(lea.getByText(/Tu organises cette lettre sans compte/)).toBeVisible();
  await expect(lea.getByText(/confiée par/)).toBeVisible();
  await lea.getByLabel("Ce que Lou écrit au Père Noël").fill("Cher Père Noël, un vélo rouge.");
  await lea.getByRole("button", { name: "Enregistrer la lettre" }).click();
  await expect(lea.getByRole("button", { name: "Lettre enregistrée ✓" })).toBeVisible();
  await lea.getByRole("button", { name: "➕ Ajouter un cadeau" }).click();
  await lea.getByLabel("Le cadeau").fill("Vélo rouge");
  await lea.getByRole("button", { name: "Ajouter le cadeau" }).click();
  await expect(lea.getByText("Personne ne l'offre encore.")).toBeVisible();
  await lea.locator("summary", { hasText: "Réglages" }).click();
  await expect(lea.getByText(/Confier la lettre/)).toHaveCount(0);
  await expect(lea.getByText(/Co-organis/)).toHaveCount(0);
  await expect(lea.getByRole("button", { name: "Supprimer cette lettre" })).toHaveCount(0);
  // She previews the family's page before it's sent.
  await lea.getByRole("link", { name: /Aperçu de la page de la famille/ }).click();
  await lea.getByRole("button", { name: "💌 Ouvrir la lettre" }).click();
  await expect(lea.getByText("Cher Père Noël, un vélo rouge.")).toBeVisible();

  // The member sees the link opened and what Léa wrote, then takes the link back.
  await page.goto(panel);
  await expect(page.getByText("Vélo rouge").first()).toBeVisible();
  await page.locator("summary", { hasText: "Réglages" }).click();
  await expect(page.getByText(/lien ouvert le/)).toBeVisible();
  await page.getByRole("button", { name: "Retirer l'accès" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Retirer l'accès" }).click();
  await expect(page.getByLabel("Prénom de la personne à qui tu confies la lettre")).toBeVisible();
  await lea.goto(link);
  await expect(lea.getByText("Ce lien ne mène nulle part")).toBeVisible();
  await ctx.close();
});
