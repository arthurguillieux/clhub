import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { LOG_FILE } from "./global-setup";
import { logLength, waitForLoggedUrl } from "./helpers/log";

// The new year being prepared is always the coming one: fixed dates would be in the past one day.
const YEAR = new Date().getFullYear();
const EVE = `${YEAR}-12-31`;
const SECOND = `${YEAR + 1}-01-02`;
/** How the pages write the 31st, as a pattern: « jeu\. 31 » one year, « ven\. 31 » the next. */
const THE_31ST = `${new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" }).format(Date.UTC(YEAR, 11, 31)).replace(".", "\\.")} 31`;
const NEW_DAY = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" }).format(Date.UTC(YEAR + 1, 0, 1)).replace(".", "\\.");

/**
 * « Nouvel an », the whole year: an edition from the spreadsheet's lists, a guest by email who answers
 * on their personal link (no account), takes on a mission and a line of the drinks; the quantities
 * follow who comes and for how long; the budget by option and presence; the request to pay, « j'ai
 * payé », the organizers' « reçu »; and next year's edition, taken over with the same guests.
 */
/** A new party starts light: switch on what these journeys use, and take the suggested drinks list and menus mission. */
async function switchOn(page: Page) {
  const tabs = page.getByRole("navigation", { name: "Organisation" });
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Ce qu'on utilise cette année" }).click();
  for (const name of ["Missions", "Listes de courses", "Budget et options"]) {
    const box = page.getByRole("checkbox", { name: new RegExp(`^${name}`) });
    await box.click();
    await expect(box).toBeChecked();
  }
  await expect(page.getByText("Budget et options : allumé")).toBeVisible();
  await close(page);
  await tabs.getByRole("button", { name: "Courses" }).click();
  await page.getByRole("button", { name: "＋ Une liste" }).click();
  await page.locator("summary", { hasText: "Listes toutes prêtes" }).click();
  await page.locator("li", { hasText: "Boissons" }).getByRole("button", { name: "Ajouter" }).click();
  await close(page);
  await expect(page.getByRole("button", { name: /^Boissons \d+ articles/ })).toBeVisible();
  await tabs.getByRole("button", { name: "Missions" }).click();
  await page.getByRole("button", { name: "＋ Une mission" }).click();
  await page.locator("summary", { hasText: "Missions toutes prêtes" }).click();
  for (const name of ["Élaboration des menus", "Playlist"]) {
    await page.locator("li", { hasText: name }).getByRole("button", { name: "Ajouter" }).click();
    await expect(page.locator("li", { hasText: name }).getByRole("button", { name: "Ajouter" })).toHaveCount(0);
  }
  await close(page);
  await tabs.getByRole("button", { name: "Invités" }).click();
}

/** Closes the window on top. */
const close = (page: Page) => page.getByRole("button", { name: "Fermer" }).last().click();

/** A guest by mail, then their invitation sent. */
async function inviteByMail(page: Page, name: string, email: string) {
  await page.getByRole("button", { name: "＋ Ajouter des invités" }).click();
  await page.getByLabel("Prénom de l'invité").fill(name);
  await page.getByLabel("Adresse mail de l'invité").fill(email);
  await page.getByRole("button", { name: "Ajouter par mail" }).click();
  await expect(page.getByLabel("Prénom de l'invité")).toHaveValue("");
  await close(page);
  await expect(page.getByRole("button", { name: new RegExp(`^${name}.*à inviter`) })).toBeVisible();
  await page.getByRole("button", { name: /^1 invitation à envoyer/ }).click();
  await page.getByRole("button", { name: "Envoyer les invitations (1)" }).click();
  // What became of each invitation shows itself.
  await expect(page.getByRole("dialog", { name: "Les invitations" }).getByText("parti", { exact: true }).first()).toBeVisible();
  await close(page);
}

test("nouvel an: invite by mail, answer without an account, quantities, budget, payments, next year", async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  await page.goto("/celebrer/nouvel-an");
  await page.getByLabel("Titre").fill(`Nouvel an ${YEAR}`);
  await page.getByLabel("Du").fill(EVE);
  await page.getByLabel("Au").fill(SECOND);
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: `Nouvel an ${YEAR}` })).toBeVisible();
  const editionUrl = page.url();
  await switchOn(page);

  // A guest outside the club, by email, and the invitation with their personal link.
  await inviteByMail(page, "Camille", "e2e-camille@example.com");
  // The organizer gets it too, to see what the others see; and once more when they ask for it.
  await expect(page.getByText("1 invitation envoyée, et aux organisateurs")).toBeVisible();
  await waitForLoggedUrl("New Year link for e2e-member1@example.com:");
  await page.getByRole("button", { name: /^e2e-member1/ }).click();
  await page.getByRole("button", { name: "L'inviter" }).click();
  const before = logLength();
  await page.getByRole("button", { name: "M'envoyer l'invitation" }).click();
  await expect.poll(() => readFileSync(LOG_FILE, "utf-8").slice(before)).toContain("New Year link for e2e-member1@example.com:");
  const report = page.getByRole("dialog", { name: "Les invitations" });
  await expect(report.getByText("parti", { exact: true })).toHaveCount(2);
  await close(page);
  await close(page);
  const link = await waitForLoggedUrl("New Year link for e2e-camille@example.com:");

  // The organizers: how to pay, an option for the place, the place's estimate.
  const tabs = page.getByRole("navigation", { name: "Organisation" });
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: /^Comment payer/ }).click();
  await page.getByRole("textbox", { name: "Comment payer" }).fill("Wero au 06 00 00 00 00 (Justine)");
  await page.getByRole("button", { name: "Enregistrer comment payer" }).click();
  await expect(page.getByText("C'est enregistré")).toBeVisible();
  await tabs.getByRole("button", { name: "Budget" }).click();
  await page.getByRole("button", { name: /^Les options/ }).click();
  await page.getByRole("button", { name: "＋ Une option" }).click();
  await page.getByLabel("Nom de l'option").fill("Chambre seule");
  await page.getByLabel("Prix de l'option").fill("76");
  await page.getByRole("button", { name: "Ajouter l'option" }).click();
  await expect(page.getByRole("button", { name: /^Chambre seule/ })).toBeVisible();
  await close(page);
  await page.getByRole("button", { name: /^Les postes/ }).click();
  await page.getByRole("button", { name: /^Le lieu/ }).click();
  await page.getByLabel("Prévision : Le lieu").fill("150");
  await page.getByRole("button", { name: "Enregistrer le poste" }).click();
  await expect(page.getByText("Poste enregistré")).toBeVisible();

  // Camille, without an account: she comes (two days of three), takes the single room, a mission, the beers.
  const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const guest = await ctx.newPage();
  await guest.goto(link);
  await expect(guest.getByText(/Salut Camille, on a 2 questions pour toi/)).toBeVisible();
  await comeOn(guest, [/31 déc/, /1 janv/]);
  await guest.getByRole("button", { name: /^Ta participation choisis ton option/ }).click();
  await guest.getByLabel("Ton option").selectOption({ label: "Chambre seule · 76,00 €" });
  await expect(guest.getByText(/Reste à verser/)).toBeVisible();
  await guest.getByRole("button", { name: "Fermer" }).click();
  await guest.getByRole("navigation", { name: "Ma page" }).getByRole("button", { name: "Tu ramènes quoi ?" }).click();
  await guest.locator("summary", { hasText: "Un régime, une allergie ?" }).click();
  await guest.getByLabel(/Régime, allergies/).fill("Végétarienne");
  await guest.getByRole("button", { name: "Enregistrer" }).click();
  await expect(guest.getByText("C'est noté pour les menus")).toBeVisible();
  await guest.locator("li", { hasText: "Playlist" }).getByRole("button", { name: "Je m'en charge" }).click();
  await expect(guest.locator("li", { hasText: "Playlist" }).getByRole("button", { name: "Je me retire" })).toBeVisible();
  await guest.locator("summary", { hasText: "Boissons" }).click();
  await guest.locator("li", { hasText: /^Bières ·/ }).getByRole("button", { name: "Je m'en occupe" }).click();
  await expect(guest.locator("li", { hasText: /^Bières ·/ }).getByText("acheté")).toBeVisible();

  // The quantities follow who comes and for how long: 3 days + 2 days = 5 days × 3,5 beers = 17,5 → one pack of 20.
  await page.goto(editionUrl);
  await tabs.getByRole("button", { name: "Courses" }).click();
  await page.getByRole("button", { name: /^Compté pour/ }).click();
  await expect(page.getByText(/soit 5 journées de présence/)).toBeVisible();
  await close(page);
  await page.getByRole("button", { name: /^Boissons/ }).click();
  await expect(page.getByRole("button", { name: /^Bières 1 lot de 20.*Camille s'en occupe/ })).toBeVisible();
  await close(page);

  // The budget: Camille's part, the request to pay, « j'ai payé », « reçu ».
  await tabs.getByRole("button", { name: "Budget" }).click();
  await page.getByRole("button", { name: /^Les options/ }).click();
  await expect(page.getByText(/il manque 74,00/)).toBeVisible(); // 150 € for the place, 76 € through Camille's option
  await close(page);
  await page.getByRole("button", { name: "Demander la participation" }).click();
  await page.getByRole("button", { name: /^Envoyer la demande/ }).click();
  await expect(page.getByText(/demandes? envoyées?/)).toBeVisible();
  await waitForLoggedUrl("New Year link for e2e-camille@example.com:");
  await guest.reload();
  await guest.getByRole("button", { name: /^Ta participation/ }).click();
  await guest.getByRole("button", { name: "J'ai payé" }).click();
  await expect(guest.getByText(/Tu as dit avoir payé/)).toBeVisible();
  await page.reload();
  await tabs.getByRole("button", { name: "Budget" }).click();
  await page.getByRole("button", { name: /^Camille dit avoir payé/ }).click();
  await page.getByRole("button", { name: "Tout reçu" }).click();
  await expect(page.getByRole("button", { name: /^Camille.*réglé ✓/ })).toBeVisible();
  // Her link was opened, the organizer's own page wasn't: the organizers see it.
  await tabs.getByRole("button", { name: "Invités" }).click();
  await page.getByRole("button", { name: /^Qui a ouvert son invitation.*1 sur 2/ }).click();
  await expect(page.getByRole("dialog", { name: "Les invitations" }).getByText(/^Page ouverte le/)).toHaveCount(1);
  await close(page);
  await guest.reload();
  await expect(guest.getByRole("button", { name: /^Ta participation réglé ✓/ })).toBeVisible();

  // Next year: the same guests, waiting for their answer again.
  await page.goto("/celebrer/nouvel-an");
  await expect(page.getByLabel("Titre")).toHaveValue(`Nouvel an ${YEAR + 1}`);
  await expect(page.getByLabel("À partir de")).toHaveValue(/[A-Z0-9]{6}/);
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: `Nouvel an ${YEAR + 1}` })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Camille.*à inviter/ })).toBeVisible();
  await ctx.close();
});

/** Touches the dates one is there: every meal of those days lights up, and it is saved by itself. */
async function comeOn(page: Page, days: RegExp[]) {
  for (const day of days) {
    const row = page.getByRole("group", { name: day });
    await row.getByRole("button", { name: /^Toute la journée/ }).click();
    await expect(row.getByText("tu es là")).toBeAttached();
  }
  await expect(page.getByText("✓ Enregistré")).toBeVisible();
}

/** The meals start folded. */
const unfold = (page: Page) => page.getByRole("button", { name: "Tout déplier" }).click();

/**
 * The organizers' comfort: a list pasted from a spreadsheet, the menus by whoever took on that mission,
 * the place by the nights, and money announced before it is spent.
 */
test("nouvel an: a pasted list, the menus, the nights, the money to come", async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000);
  const shot = async (p: typeof page, name: string) => {
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/nye-${name}.png`, fullPage: true, caret: "initial" });
  };
  const title = `Nouvel an ${Date.now()}`;
  await page.goto("/celebrer/nouvel-an");
  await page.getByLabel("Titre").fill(title);
  await page.getByLabel("Du").fill(EVE);
  await page.getByLabel("Au").fill(SECOND);
  const from = page.getByLabel("À partir de");
  if (await from.count()) await from.selectOption("");
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await switchOn(page);

  // Pasted from a spreadsheet: read, corrected, added.
  await page.getByRole("button", { name: "＋ Ajouter des invités" }).click();
  await page.getByRole("button", { name: "Une liste Excel" }).click();
  await page.getByLabel("La liste copiée d'Excel").fill("Prénom\tMail\nCamille\te2e-menus@example.com\nNoé\t\nTotal\t");
  await page.getByRole("button", { name: "Lire la liste" }).click();
  await expect(page.getByLabel("Nom, ligne 1")).toHaveValue("Camille");
  await page.getByLabel("Ajouter la ligne 3").uncheck();
  await shot(page, "excel");
  await page.getByRole("button", { name: "Ajouter 2 invités" }).click();
  await expect(page.getByText("2 ajoutés")).toBeVisible();
  await close(page);
  await expect(page.getByRole("button", { name: /^Noé.*envoie-lui son lien/ })).toBeVisible();
  await page.getByRole("button", { name: /^1 invitation à envoyer/ }).click();
  await page.getByRole("button", { name: "Envoyer les invitations (1)" }).click();
  // What became of each invitation shows itself.
  await expect(page.getByRole("dialog", { name: "Les invitations" }).getByText("parti", { exact: true }).first()).toBeVisible();
  await close(page);
  await expect(page.getByRole("button", { name: /^Camille.*mail parti le/ })).toBeVisible();
  await shot(page, "invites");
  const link = await waitForLoggedUrl("New Year link for e2e-menus@example.com:");

  // The place: an option, by the nights.
  const tabs = page.getByRole("navigation", { name: "Organisation" });
  await tabs.getByRole("button", { name: "Budget" }).click();
  await page.getByRole("button", { name: /^Les options/ }).click();
  await page.getByRole("button", { name: "＋ Une option" }).click();
  await page.getByLabel("Nom de l'option").fill("Chambre double");
  await page.getByLabel("Prix de l'option").fill("80");
  await page.getByRole("button", { name: "Ajouter l'option" }).click();
  await expect(page.getByRole("button", { name: /^Chambre double/ })).toBeVisible();
  await page.getByLabel("Payer le lieu selon les nuits passées").click();
  await expect(page.getByText(/en paie la moitié/)).toBeVisible();

  // Camille: one night of two, and the menus.
  const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] }, viewport: { width: 390, height: 844 } });
  const guest = await ctx.newPage();
  await guest.goto(link);
  await shot(guest, "fiche-tel");
  await comeOn(guest, [/31 déc/, /1 janv/]);
  await shot(guest, "fiche-remplie-tel");
  await guest.getByRole("button", { name: /^Ta participation/ }).click();
  await guest.getByLabel("Ton option").selectOption({ index: 1 });
  await expect(guest.getByText("Le lieu (1 nuit sur 2)")).toBeVisible();
  await shot(guest, "participation-tel");
  await guest.getByRole("button", { name: "Fermer" }).click();
  await guest.getByRole("navigation", { name: "Ma page" }).getByRole("button", { name: "Tu ramènes quoi ?" }).click();
  const mission = guest.locator("li", { hasText: "Élaboration des menus" });
  await mission.getByRole("button", { name: "Je m'en charge" }).click();
  await unfold(guest);
  await guest.getByRole("button", { name: new RegExp(`^Mettre un plat au menu : Dîner, ${THE_31ST}`) }).click();
  const box = guest.getByLabel(new RegExp(`^Un plat pour : Dîner, ${THE_31ST}`));
  await box.fill("Raclette");
  await box.locator("xpath=ancestor::form").getByRole("button", { name: "Mettre au menu" }).click();
  await guest.getByRole("button", { name: /^Raclette au menu/ }).click();
  await guest.getByRole("button", { name: "2 · Ingrédients" }).click();
  const form = guest.getByRole("form", { name: "Nouvel ingrédient : Raclette" });
  await form.getByLabel("Ingrédient", { exact: true }).fill("Fromage");
  await form.getByLabel("Quantité").fill("0,2");
  await form.getByLabel("Unité").fill("kg");
  await form.getByLabel("Prix (€)").fill("15");
  await form.getByLabel("Ce prix est").selectOption("unit");
  await form.getByRole("button", { name: "Ajouter l'ingrédient" }).click();
  await expect(guest.getByText(/0,2 kg par personne, soit 0,4 kg/)).toBeVisible(); // two at the table
  await expect(guest.getByText(/Tous les repas : 6,00/)).toBeVisible();
  await shot(guest, "repas-tel");
  await guest.getByRole("button", { name: "Fermer" }).click();

  // She'll do that shopping: it comes off at once, then for its real amount.
  await guest.getByRole("navigation", { name: "Ma page" }).getByRole("button", { name: "Tu viens quand ?" }).click();
  await guest.getByRole("button", { name: /^Ta participation/ }).click();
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
  await tabs.getByRole("button", { name: "Repas" }).click();
  await shot(page, "repas");
  await page.getByRole("button", { name: new RegExp(`^Dîner, ${THE_31ST} déc\\. : 1 prévu`) }).click();
  await expect(page.getByRole("button", { name: /^Raclette/ })).toBeVisible();
  await close(page);
  await tabs.getByRole("button", { name: "Courses" }).click();
  await shot(page, "listes");
  await page.getByRole("button", { name: /^Courses des repas/ }).click();
  await expect(page.getByLabel("Qui s'occupe de : Fromage")).toBeVisible();
  await close(page);
  await tabs.getByRole("button", { name: "Budget" }).click();
  await expect(page.getByText(/1 nuit sur 2 · a avancé 7,50/)).toBeVisible();
  await shot(page, "budget");
  await ctx.close();

  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Supprimer ce nouvel an" }).click();
  await page.getByRole("button", { name: "Supprimer le nouvel an", exact: true }).click();
  await expect(page.getByText(`« ${title} » supprimé`)).toBeVisible();
});

/** A light party: meals set by their moment and moved in the day, who comes to which meal, what each brings, an idea someone takes. */
test("nouvel an: meals by moment, who comes to which, what each brings", async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  await page.goto("/celebrer/nouvel-an");
  await page.getByLabel("Titre").fill(`Petit nouvel an ${Date.now()}`);
  await page.getByLabel("Du").fill(EVE);
  await page.getByLabel("Au").fill(SECOND);
  const from = page.getByLabel("À partir de");
  if (await from.count()) await from.selectOption("");
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: /Petit nouvel an/ })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "Organisation" });

  // A light start: no budget to take out; the shopping has its tab as soon as there are meals.
  await expect(tabs.getByRole("button", { name: "Courses" })).toHaveCount(1);
  await expect(tabs.getByRole("button", { name: "Budget" })).toHaveCount(0);

  // The meals: three a day to begin with; one is unticked, one with its own name is added and moved up.
  await tabs.getByRole("button", { name: "Repas" }).click();
  await page.getByRole("button", { name: "📅 Les repas prévus" }).click();
  const lunchOfThe31st = page.getByRole("checkbox", { name: /^Prévu : Déjeuner, .*31/ });
  await expect(page.getByRole("checkbox", { name: /^Prévu : / })).toHaveCount(9);
  await expect(lunchOfThe31st).toBeChecked();
  await lunchOfThe31st.click();
  await expect(lunchOfThe31st).not.toBeChecked();
  await close(page);
  await expect(page.getByRole("button", { name: new RegExp(`^Déjeuner, ${THE_31ST}`) })).toHaveCount(0);
  await page.getByRole("button", { name: "＋ Un autre repas" }).click();
  await page.getByLabel("Jour du repas").selectOption({ index: 1 });
  await page.getByLabel("Moment du repas").selectOption("Autre");
  await page.getByLabel("Nom du repas").fill("Galette");
  await page.getByRole("button", { name: "Ajouter ce repas" }).click();
  const edit = page.locator("summary", { hasText: "le renommer" });
  await page.getByRole("button", { name: new RegExp(`^Petit déjeuner, ${NEW_DAY}`) }).click();
  await edit.click();
  await expect(page.getByRole("button", { name: new RegExp(`^Monter : Petit déjeuner, ${NEW_DAY}`) })).toBeDisabled(); // placed at its moment
  await close(page);
  await page.getByRole("button", { name: new RegExp(`^Galette, ${NEW_DAY}`) }).click();
  await edit.click();
  const up = page.getByRole("button", { name: /^Monter : Galette/ });
  await expect(up).toBeEnabled(); // not while the new meal is still being saved
  for (let i = 0; i < 3 && (await up.isEnabled()); i++) {
    await up.click();
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  }
  await expect(up).toBeDisabled(); // first of its day
  await close(page);

  // A guest comes by mail, and answers on her own page.
  await tabs.getByRole("button", { name: "Invités" }).click();
  await inviteByMail(page, "Camille", "e2e-camille2@example.com");
  const link = await waitForLoggedUrl("New Year link for e2e-camille2@example.com:");
  const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const guest = await ctx.newPage();
  await guest.goto(link);
  // The days are there at once, nothing lit; several touches in a row are all kept.
  await expect(guest.getByRole("heading", { name: /^Touche les repas où tu seras là/ })).toBeVisible();
  const boxes = guest.getByRole("checkbox");
  await expect(boxes).toHaveCount(9);
  for (const box of await boxes.all()) {
    await expect(box).not.toBeChecked();
    await box.click();
  }
  const dinner = guest.getByRole("checkbox", { name: "Dîner" }).first();
  await dinner.click();
  await expect(guest.getByText("✓ Enregistré")).toBeVisible();
  // « Je viens pas » hides the days; taken back, what she had lit is still there.
  const no = guest.getByRole("button", { name: "Je viens pas" });
  await no.click();
  await expect(no).toHaveAttribute("aria-pressed", "true");
  await expect(guest.getByRole("group", { name: /31 déc/ })).toHaveCount(0);
  await no.click();
  await expect(no).toHaveAttribute("aria-pressed", "false");
  await guest.reload();
  await expect(dinner).not.toBeChecked();
  await expect(guest.getByRole("checkbox", { checked: true })).toHaveCount(8);
  // What she brings, and an idea left for someone else.
  const mine = guest.getByRole("navigation", { name: "Ma page" });
  await mine.getByRole("button", { name: "Tu ramènes quoi ?" }).click();
  // Days start folded; one opens with all its meals open.
  await expect(guest.getByRole("button", { name: /^J'apporte quelque chose/ })).toHaveCount(0);
  await guest.getByRole("button", { name: /1 janv\./ }).click();
  await expect(guest.getByRole("button", { name: /^J'apporte quelque chose : .*1 janv/ })).toHaveCount(4);
  const sheet = guest.getByRole("dialog");
  const bring = guest.getByRole("button", { name: new RegExp(`^J'apporte quelque chose : Petit déjeuner, ${NEW_DAY} 1`) });
  // A game: its window opens at once, on a name and a kind; the rest follows.
  await bring.click();
  await expect(sheet.getByRole("button", { name: "J'apporte ça" })).toBeDisabled();
  await sheet.getByLabel("C'est quoi ?").fill("un jeu de cartes");
  await expect(sheet.getByLabel("Joueurs")).toHaveCount(0);
  await sheet.getByLabel("Plutôt…").selectOption("game");
  await expect(sheet.getByText("2 · Ingrédients")).toHaveCount(0);
  await sheet.getByLabel("Joueurs").fill("4 à 8");
  await sheet.getByLabel("Durée").fill("30 min");
  if (process.env.SHOTS) await guest.screenshot({ path: `${process.env.SHOTS}/apporte-jeu.png`, caret: "initial" });
  await sheet.getByRole("button", { name: "J'apporte ça" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(guest.getByRole("button", { name: /^un jeu de cartes toi · Jeu · 4 à 8 joueurs · 30 min/ })).toBeVisible();
  // A dish: the whole sheet, its ingredients from the same window.
  await bring.click();
  await sheet.getByLabel("C'est quoi ?").fill("des viennoiseries");
  await sheet.getByLabel("Plutôt…").selectOption("dish");
  if (process.env.SHOTS) await guest.screenshot({ path: `${process.env.SHOTS}/apporte-plat.png`, caret: "initial" });
  await sheet.getByRole("button", { name: "2 · Ingrédients" }).click();
  await expect(sheet.getByRole("form", { name: "Nouvel ingrédient : des viennoiseries" })).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(guest.getByRole("button", { name: /^des viennoiseries toi/ })).toHaveCount(1);
  // An idea stays light; taking one on opens its sheet.
  await guest.getByRole("button", { name: new RegExp(`^Une idée : Petit déjeuner, ${NEW_DAY} 1`) }).click();
  await guest.getByLabel(new RegExp(`^Ton idée pour : Petit déjeuner, ${NEW_DAY} 1`)).fill("un paquet de chips");
  await guest.getByRole("button", { name: "Proposer une idée" }).click();
  await expect(guest.getByRole("button", { name: /^un paquet de chips idée/ })).toBeVisible();
  await guest.getByRole("button", { name: "Je m'en charge" }).click();
  await sheet.getByLabel("Plutôt…").selectOption("ready");
  await sheet.getByLabel("Combien ?").fill("3 paquets");
  await sheet.getByRole("button", { name: "Enregistrer la fiche" }).click();
  await expect(guest.getByRole("button", { name: /^un paquet de chips toi · À manger · 3 paquets/ })).toBeVisible();

  // The dish's sheet: its parts, the oven, an ingredient on her own shopping and one on the shared one.
  await guest.getByRole("button", { name: /^des viennoiseries/ }).click();
  await sheet.getByLabel("Parts").fill("8");
  await guest.getByRole("button", { name: "Four", exact: true }).click();
  await guest.getByRole("button", { name: "Enregistrer la fiche" }).click();
  await expect(guest.getByText("four : 1")).toBeVisible();
  await guest.getByRole("button", { name: "2 · Ingrédients" }).click();
  const add = guest.getByRole("form", { name: "Nouvel ingrédient : des viennoiseries" });
  await add.getByLabel("Ingrédient", { exact: true }).fill("Confiture");
  await add.getByLabel("Où l'ajouter").selectOption({ label: "Sur mes courses" });
  await add.getByRole("button", { name: "Ajouter l'ingrédient" }).click();
  await expect(guest.getByRole("checkbox", { name: /Confiture/ })).toBeVisible();
  await add.getByLabel("Ingrédient", { exact: true }).fill("Beurre");
  await add.getByLabel("Où l'ajouter").selectOption({ label: "Sur les courses communes" });
  await add.getByLabel("Rayon").selectOption("Frais");
  await add.getByRole("button", { name: "Ajouter l'ingrédient" }).click();
  await expect(sheet.getByText("Beurre")).toBeVisible();
  await expect(add.getByLabel("Ingrédient", { exact: true })).toHaveValue("");
  // One button for the whole sheet, whichever tab one is on: an ingredient typed but not added, and a
  // change made on the first tab, are both saved by « Enregistrer la fiche ».
  await add.getByLabel("Ingrédient", { exact: true }).fill("Sucre");
  await add.getByLabel("Où l'ajouter").selectOption({ label: "Sur mes courses" });
  await guest.getByRole("button", { name: "1 · Le plat" }).click();
  await sheet.getByLabel("Parts").fill("10");
  await guest.getByRole("button", { name: "2 · Ingrédients" }).click();
  await expect(add.getByLabel("Ingrédient", { exact: true })).toHaveValue("Sucre");
  await expect(guest.getByRole("button", { name: "Enregistrer la fiche" })).toBeEnabled();
  await guest.getByRole("button", { name: "Enregistrer la fiche" }).click();
  await expect(guest.getByRole("checkbox", { name: /Sucre/ })).toBeVisible();
  await expect(add.getByLabel("Ingrédient", { exact: true })).toHaveValue("");
  await expect(guest.getByRole("button", { name: "Enregistrer la fiche" })).toBeDisabled();
  await guest.getByRole("button", { name: "1 · Le plat" }).click();
  await expect(sheet.getByLabel("Parts")).toHaveValue("10");
  await guest.getByRole("button", { name: "Fermer" }).click();
  await expect(guest.getByRole("heading", { name: /Les courses communes/ })).toBeVisible();
  await guest.screenshot({ path: "test-results/nye-repas-invite.png", fullPage: true });

  // The night: the organizers give a place on the spot, she asks for it.
  await page.reload();
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Ce qu'on utilise cette année" }).click();
  await page.getByRole("checkbox", { name: /^Couchage/ }).click();
  await expect(page.getByRole("checkbox", { name: /^Couchage/ })).toBeChecked();
  await close(page);
  await tabs.getByRole("button", { name: "Couchage" }).click();
  await page.getByRole("button", { name: "＋ Proposer un couchage" }).click();
  const offer = page.getByRole("form", { name: "Proposer un couchage" });
  await offer.getByLabel("Quoi").fill("Chambre du haut");
  await offer.getByRole("button", { name: "Proposer" }).click();
  await expect(page.getByRole("button", { name: /^Chambre du haut.*1 libre/ })).toBeVisible();
  await guest.reload();
  await mine.getByRole("button", { name: "Tu dors où ?" }).click();
  await expect(guest.getByRole("button", { name: "Je me débrouille" })).toHaveAttribute("aria-pressed", "false");
  await guest.getByRole("button", { name: "Demander" }).click();
  await expect(guest.getByText("Ta demande attend une réponse")).toBeVisible();
  await page.reload();
  await tabs.getByRole("button", { name: "Couchage" }).click();
  await page.getByRole("button", { name: /^Camille demande.*Chambre du haut/ }).click();
  await page.getByRole("button", { name: "Accepter Camille" }).click();
  await close(page);
  await expect(page.getByRole("button", { name: /^Chambre du haut Camille complet/ })).toBeVisible();
  await guest.reload();
  await mine.getByRole("button", { name: "Tu dors où ?" }).click();
  await expect(guest.getByText("C'est pour toi ✓")).toBeVisible();
  await guest.screenshot({ path: "test-results/nye-dodo-invite.png", fullPage: true });

  // Nothing to confirm: all three are answered, and the organizers see where everyone stands.
  await expect(guest.getByText(/Salut Camille, tout est rempli/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^Qui a tout rempli/ }).click();
  await page.getByRole("button", { name: /^Jours et repas/ }).click();
  await expect(page.getByRole("button", { name: /^Couchage/ }).last()).toContainText("sur 2");
  await page.screenshot({ path: "test-results/nye-suivi.png", fullPage: true });
  await ctx.close();

  // The organizers see it on the meal.
  await page.reload();
  await tabs.getByRole("button", { name: "Repas" }).click();
  await page.getByRole("button", { name: new RegExp(`^Petit déjeuner, ${NEW_DAY}`) }).click();
  await expect(page.getByRole("button", { name: /^des viennoiseries Camille/ })).toBeVisible();
  await close(page);
  // An organizer can write a dish down in someone's name.
  await page.getByRole("button", { name: new RegExp(`^Dîner, ${THE_31ST}`) }).click();
  await page.getByRole("button", { name: new RegExp(`^Pour quelqu'un : Dîner, ${THE_31ST}`) }).click();
  await page.getByRole("combobox", { name: /^Au nom de qui/ }).selectOption({ label: "Camille" });
  await page.getByLabel("C'est quoi ?").fill("un gratin");
  await page.getByLabel("Plutôt…").selectOption("dish");
  await page.getByRole("button", { name: "Ajouter à son nom" }).click();
  await expect(page.getByRole("button", { name: /^un gratin Camille/ })).toBeVisible();
  await close(page);

  // What the organizer knows, filled in for her; and the invitation by WhatsApp.
  await tabs.getByRole("button", { name: "Invités" }).click();
  await page.getByRole("button", { name: /^Camille/ }).click();
  await page.getByRole("button", { name: "Ses infos" }).click();
  await page.getByLabel("Numéro de Camille").fill("06 12 34 56 78");
  await page.getByRole("button", { name: "Enregistrer ses infos" }).click();
  await expect(page.getByRole("button", { name: "Enregistrer ses infos" })).toBeDisabled();
  await page.getByRole("button", { name: "Sa réponse" }).click();
  await page.getByLabel("Régime de Camille").fill("sans gluten");
  await page.getByRole("button", { name: "Enregistrer sa fiche" }).click();
  await expect(page.getByRole("button", { name: /^Camille.*sans gluten/ })).toBeVisible();
  await page.getByRole("button", { name: "L'inviter" }).click();
  // The message opens in WhatsApp: nothing is really opened here.
  await page.evaluate(() => {
    window.open = (url) => {
      document.body.dataset.opened = String(url);
      return null;
    };
  });
  await page.getByRole("button", { name: "💬 WhatsApp" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-opened", /^https:\/\/wa\.me\/33612345678\?text=Salut%20Camille/);

  // Invited meal by meal: what is closed to her leaves her page.
  await page.locator("summary", { hasText: "À quels repas inviter Camille" }).click();
  const lunch = page.getByRole("button", { name: /1 janv\. : Déjeuner$/ });
  await lunch.click();
  await expect(lunch).toHaveAttribute("aria-pressed", "false");
  const again = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const her = await again.newPage();
  await her.goto(link);
  await expect(her.getByRole("heading", { name: /^Touche les repas/ })).toBeVisible();
  await expect(her.getByRole("checkbox", { name: "Déjeuner", exact: true })).toHaveCount(1); // the 2nd's only
  // Nothing of the closed lunch is left, in the programme either.
  await expect(her.getByRole("group", { name: /1 janv\./ })).toBeVisible();
  await again.close();

  // The invitation in the organizers' own words, and a word to the guests.
  await page.reload();
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: /^Le mail d'invitation/ }).click();
  const line = (name: string) => page.getByRole("button", { name: `Changer : ${name}` }).click();
  await line("Texte");
  await page.getByRole("textbox", { name: "Texte", exact: true }).fill("Salut {prénom}, on remet ça !");
  await expect(page.getByText(/^Salut \S+, on remet ça !$/).last()).toBeVisible();
  // Every line is theirs: one rewritten, one taken out; the preview follows the list.
  await line("Phrase d'invitation");
  await page.getByRole("textbox", { name: "Phrase d'invitation" }).fill("{prénom}, {orga} compte sur toi !");
  await expect(page.getByText(/^\S+, \S+ compte sur toi !$/).last()).toBeVisible();
  await expect(page.getByText(/^Ce lien est le tien/)).toHaveCount(2);
  await line("Petite ligne du bas");
  await page.getByRole("button", { name: "Retirer : Petite ligne du bas" }).click();
  await expect(page.getByText(/^Ce lien est le tien/)).toHaveCount(0);
  await page.getByRole("button", { name: "Enregistrer le mail" }).click();
  await expect(page.getByRole("button", { name: "Reprendre le mail du CLHUB" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enregistrer le mail" })).toBeDisabled();
  if (process.env.SHOTS) await page.getByRole("dialog").screenshot({ path: `${process.env.SHOTS}/nye-mail.png`, caret: "initial" });
  await close(page);
  await page.getByRole("button", { name: /^Envoyer une info aux invités/ }).click();
  await page.getByRole("textbox", { name: "Objet", exact: true }).fill("L'heure");
  await page.getByRole("textbox", { name: "Message", exact: true }).fill("On commence à 19 h.");
  await page.getByRole("button", { name: "Envoyer le message" }).click();
  await page.getByRole("button", { name: "Oui, envoyer à 1 invité" }).click();
  await expect(page.getByText("Message envoyé à 1 invité")).toBeVisible();
});
