import { test, expect } from "@playwright/test";
import { waitForLoggedUrl } from "./helpers/log";

/**
 * « Nouvel an », the whole year: an edition from the spreadsheet's lists, a guest by email who answers
 * on their personal link (no account), takes on a mission and a line of the drinks; the quantities
 * follow who comes and for how long; the budget by option and presence; the request to pay, « j'ai
 * payé », the organizers' « reçu »; and next year's edition, taken over with the same guests.
 */
test("nouvel an: invite by mail, answer without an account, quantities, budget, payments, next year", async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  await page.goto("/celebrer/nouvel-an");
  await page.getByLabel("Titre").fill("Nouvel an 2026");
  await page.getByLabel("Du").fill("2026-12-31");
  await page.getByLabel("Au").fill("2027-01-02");
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: "Nouvel an 2026" })).toBeVisible();
  const editionUrl = page.url();

  // A guest outside the club, by email, and the invitation with their personal link.
  await page.getByLabel("Prénom de l'invité").fill("Camille");
  await page.getByLabel("Adresse mail de l'invité").fill("e2e-camille@example.com");
  await page.getByRole("button", { name: "Ajouter par mail" }).click();
  await expect(page.getByRole("button", { name: /^Camille/ })).toBeVisible();
  await page.getByRole("button", { name: "Envoyer les invitations (1)" }).click();
  await expect(page.getByText("1 invitation envoyée")).toBeVisible();
  const link = await waitForLoggedUrl("New Year link for e2e-camille@example.com:");

  // The organizers: how to pay, an option for the place, the place's estimate.
  const tabs = page.getByRole("navigation", { name: "Organisation" });
  await tabs.getByRole("button", { name: "Réglages" }).click();
  await page.getByLabel("Comment payer").fill("Wero au 06 00 00 00 00 (Justine)");
  await page.getByRole("button", { name: "Enregistrer les réglages" }).click();
  await expect(page.getByText("Réglages enregistrés")).toBeVisible();
  await tabs.getByRole("button", { name: "Budget" }).click();
  await page.getByLabel("Nouvelle option").fill("Chambre seule");
  await page.getByLabel("Prix de l'option").fill("76");
  await page.getByRole("button", { name: "Ajouter l'option" }).click();
  await page.getByLabel("Prévision : Le lieu").fill("150");
  await page.getByRole("button", { name: "Enregistrer" }).first().click();
  await expect(page.getByText("Poste enregistré")).toBeVisible();

  // Camille, without an account: she comes (two days of three), takes the single room, a mission, the beers.
  const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const guest = await ctx.newPage();
  await guest.goto(link);
  await expect(guest.getByText(/Bonjour Camille/)).toBeVisible();
  await guest.getByRole("button", { name: "Je viens" }).click();
  await expect(guest.getByRole("button", { name: "Je viens" })).toHaveAttribute("aria-pressed", "true");
  await guest.getByRole("button", { name: /2 janv/ }).click();
  await expect(guest.getByRole("button", { name: /2 janv/ })).toHaveAttribute("aria-pressed", "false");
  await guest.getByLabel("Ton option").selectOption({ label: "Chambre seule · 76,00 €" });
  await guest.getByLabel(/Régime, allergies/).fill("Végétarienne");
  await guest.getByRole("button", { name: "Enregistrer" }).click();
  await expect(guest.getByText("C'est noté pour les menus")).toBeVisible();
  await expect(guest.getByText(/Reste à verser/)).toBeVisible();
  await guest.locator("li", { hasText: "Playlist" }).getByRole("button", { name: "Je m'en charge" }).click();
  await expect(guest.locator("li", { hasText: "Playlist" }).getByRole("button", { name: "Je me retire" })).toBeVisible();
  await guest.locator("summary", { hasText: "Boissons" }).click();
  await guest.locator("li", { hasText: /^Bières ·/ }).getByRole("button", { name: "Je m'en occupe" }).click();
  await expect(guest.locator("li", { hasText: /^Bières ·/ }).getByText("acheté")).toBeVisible();

  // The quantities follow who comes and for how long: 3 days + 2 days = 5 days × 3,5 beers = 17,5 → one pack of 20.
  await page.goto(editionUrl);
  await tabs.getByRole("button", { name: "Listes" }).click();
  await expect(page.getByText(/^Bières · 1 lot de 20/)).toBeVisible();
  await expect(page.getByText(/Camille s'en occupe/)).toBeVisible();
  await expect(page.getByText(/soit 5 journées de présence/)).toBeVisible();

  // The budget: Camille's part, the request to pay, « j'ai payé », « reçu ».
  await tabs.getByRole("button", { name: "Budget" }).click();
  await expect(page.getByText(/il manque 74,00/)).toBeVisible(); // 150 € for the place, 76 € through Camille's option
  await page.getByRole("button", { name: "Envoyer la demande de participation" }).click();
  await expect(page.getByText(/demandes? envoyées?/)).toBeVisible();
  await waitForLoggedUrl("New Year link for e2e-camille@example.com:");
  await guest.reload();
  await guest.getByRole("button", { name: "J'ai payé" }).click();
  await expect(guest.getByText(/Tu as dit avoir payé/)).toBeVisible();
  await page.reload();
  await tabs.getByRole("button", { name: "Budget" }).click();
  const camille = page.locator("div.px-4", { hasText: /^Camille/ }).filter({ hasText: "dit avoir payé" });
  await expect(camille).toBeVisible();
  await camille.getByRole("button", { name: "Tout reçu" }).click();
  await expect(camille.getByText("réglé ✓")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("Tout est réglé ✓")).toBeVisible();

  // Next year: the same guests, waiting for their answer again.
  await page.goto("/celebrer/nouvel-an");
  await expect(page.getByLabel("Titre")).toHaveValue("Nouvel an 2027");
  await expect(page.getByLabel("À partir de")).toHaveValue(/[A-Z0-9]{6}/);
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: "Nouvel an 2027" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Camille.*pas répondu/ })).toBeVisible();
  await ctx.close();
});

/**
 * The organizers' comfort: a list pasted from a spreadsheet, the menus by whoever took on that mission,
 * the place by the nights, and money announced before it is spent.
 */
test("nouvel an: a pasted list, the menus, the nights, the money to come", async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000);
  const shot = async (p: typeof page, name: string) => {
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/nye-${name}.png`, fullPage: true });
  };
  const title = `Nouvel an ${Date.now()}`;
  await page.goto("/celebrer/nouvel-an");
  await page.getByLabel("Titre").fill(title);
  await page.getByLabel("Du").fill("2026-12-31");
  await page.getByLabel("Au").fill("2027-01-02");
  const from = page.getByLabel("À partir de");
  if (await from.count()) await from.selectOption("");
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  // Pasted from a spreadsheet: read, corrected, added.
  await page.getByRole("button", { name: "Une liste Excel" }).click();
  await page.getByLabel("La liste copiée d'Excel").fill("Prénom\tMail\nCamille\te2e-menus@example.com\nNoé\t\nTotal\t");
  await page.getByRole("button", { name: "Lire la liste" }).click();
  await expect(page.getByLabel("Nom, ligne 1")).toHaveValue("Camille");
  await page.getByLabel("Ajouter la ligne 3").uncheck();
  await shot(page, "excel");
  await page.getByRole("button", { name: "Ajouter 2 invités" }).click();
  await expect(page.getByText("2 ajoutés")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Noé.*envoie-lui son lien/ })).toBeVisible();
  await page.getByRole("button", { name: "Envoyer les invitations (1)" }).click();
  await expect(page.getByRole("button", { name: /^Camille.*mail parti le/ })).toBeVisible();
  await shot(page, "invites");
  const link = await waitForLoggedUrl("New Year link for e2e-menus@example.com:");

  // The place: an option, by the nights.
  const tabs = page.getByRole("navigation", { name: "Organisation" });
  await tabs.getByRole("button", { name: "Budget" }).click();
  await page.getByLabel("Nouvelle option").fill("Chambre double");
  await page.getByLabel("Prix de l'option").fill("80");
  await page.getByRole("button", { name: "Ajouter l'option" }).click();
  await expect(page.getByLabel("Prix : Chambre double")).toBeVisible();
  await page.getByLabel("Payer le lieu selon les nuits passées").click();
  await expect(page.getByText(/en paie la moitié/)).toBeVisible();

  // Camille: one night of two, and the menus.
  const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] }, viewport: { width: 390, height: 844 } });
  const guest = await ctx.newPage();
  await guest.goto(link);
  await guest.getByRole("button", { name: "Je viens" }).click();
  await guest.getByRole("button", { name: /2 janv/ }).click();
  await guest.getByLabel("Ton option").selectOption({ index: 1 });
  await expect(guest.getByText("Le lieu (1 nuit sur 2)")).toBeVisible();
  const mission = guest.locator("li", { hasText: "Élaboration des menus" });
  await mission.getByRole("button", { name: "Je m'en charge" }).click();
  await mission.getByRole("link", { name: /Préparer les menus/ }).click();
  await expect(guest.getByRole("heading", { name: "Les menus" })).toBeVisible();
  await guest.getByLabel(/^Nouveau plat : Soir, jeu\. 31/).fill("Raclette");
  await guest.getByRole("button", { name: "Ajouter le plat" }).first().click();
  const form = guest.getByRole("form", { name: "Nouvel ingrédient : Raclette" });
  await form.getByLabel("Ingrédient").fill("Fromage");
  await form.getByLabel("Quantité").fill("0,2");
  await form.getByRole("textbox", { name: "Unité" }).fill("kg");
  await form.getByLabel("Prix (€)").fill("15");
  await form.getByLabel("Ce prix est").selectOption("unit");
  await form.getByRole("button", { name: "Ajouter l'ingrédient" }).click();
  await expect(guest.getByText(/0,2 kg par personne, soit 0,4 kg/)).toBeVisible(); // two at the table
  await expect(guest.getByText(/Tous les repas : 6,00/)).toBeVisible();
  await shot(guest, "menus-tel");

  // She'll do that shopping: it comes off at once, then for its real amount.
  await guest.getByRole("link", { name: "← Ma page" }).click();
  await guest.locator("summary", { hasText: "je vais le faire" }).click();
  await guest.getByRole("button", { name: "Je vais l'avancer" }).click();
  await guest.getByLabel("Ce que c'était").fill("Le fromage");
  await guest.getByLabel("Montant de l'avance").fill("6");
  await guest.getByLabel("Pour quoi").selectOption({ label: "Courses des repas" });
  await guest.getByRole("button", { name: "Noter l'avance prévue" }).click();
  await expect(guest.getByText("Ce que tu vas avancer")).toBeVisible();
  await shot(guest, "avance-tel");
  await guest.getByRole("button", { name: "C'est payé", exact: true }).click();
  await guest.getByLabel("Montant exact : Le fromage").fill("7,50");
  await guest.getByRole("button", { name: "Noter le montant payé" }).click();
  await expect(guest.getByText("Ce que tu as avancé")).toBeVisible();
  await expect(guest.getByText("Ce que tu vas avancer")).toHaveCount(0);

  // The organizers see it all.
  await page.reload();
  await tabs.getByRole("button", { name: "Menus" }).click();
  await expect(page.getByRole("button", { name: /^Raclette/ })).toBeVisible();
  await shot(page, "menus");
  await tabs.getByRole("button", { name: "Listes" }).click();
  await expect(page.getByLabel("Qui s'occupe de : Fromage")).toBeVisible();
  await shot(page, "listes");
  await tabs.getByRole("button", { name: "Budget" }).click();
  await expect(page.getByText(/1 nuit sur 2 · a avancé 7,50/)).toBeVisible();
  await shot(page, "budget");
  await ctx.close();

  await tabs.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Supprimer ce nouvel an" }).click();
  await page.getByRole("button", { name: "Supprimer le nouvel an", exact: true }).click();
  await expect(page.getByText(`« ${title} » supprimé`)).toBeVisible();
});
