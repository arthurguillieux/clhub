import { test, expect, type Page } from "@playwright/test";
import { createTestMember } from "./helpers/db";
import { waitForLoggedUrl } from "./helpers/log";

async function addGuest(page: Page, name: string, email: string) {
  await page.getByLabel("Prénom de l'invité").fill(name);
  await page.getByLabel("Adresse mail de l'invité").fill(email);
  await page.getByRole("button", { name: "Ajouter", exact: true }).last().click();
  await expect(page.getByText(email)).toBeVisible();
}

/**
 * The Secret Santa end to end: an organizer sets it up with guests and an exclusion rule the draw
 * can't satisfy until a fourth person joins, launches it, a guest with no account opens their gift
 * and writes their letter; the organizer sees nothing of the draw until they unmask it, archives
 * the event and starts next year's. The draw itself is unit-tested in modules/santa/domain.
 */
// Dates from today on: a meal day gone by is folded away on the guest's page, and the next year's title follows the calendar.
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const YEAR = new Date().getFullYear();

test("secret santa: setup, exclusion, launch, gift, unmask, archive, next year", async ({ page, browser, baseURL }) => {
  await page.goto("/jeux/santa");
  await page.getByLabel("Nom du Secret Santa").fill(`Noël ${YEAR}`);
  await page.getByRole("button", { name: "Organiser un Secret Santa" }).click();
  await expect(page).toHaveURL(/\/santa\/[A-Z0-9]{6}\/panneau$/);

  // The white theme changes the page at once, and follows the event everywhere from here on.
  await expect(page.locator("main.santa-blanc")).toHaveCount(0);
  await page.getByRole("radio", { name: /Noël blanc/ }).click();
  await expect(page.locator("main.santa-blanc")).toBeVisible();

  await addGuest(page, "Alice", "alice@example.com");
  await addGuest(page, "Bob", "bob@example.com");
  await addGuest(page, "Chloé", "chloe@example.com");

  // With three people, keeping Alice and Bob apart leaves no possible draw.
  await page.getByLabel("Qui", { exact: true }).selectOption({ label: "Alice" });
  await page.getByLabel("Avec qui").selectOption({ label: "Bob" });
  await page.getByRole("button", { name: "Ajouter la règle" }).click();
  await expect(page.getByText("Alice et Bob ne peuvent pas se tirer")).toBeVisible();
  await expect(page.getByText("Ces exclusions rendent le tirage impossible")).toBeVisible();
  await expect(page.getByRole("button", { name: /Lancer le tirage/ })).toBeDisabled();

  await addGuest(page, "Dan", "dan@example.com");
  await expect(page.getByText("Ces exclusions rendent le tirage impossible")).toBeHidden();

  await page.getByRole("button", { name: /Lancer le tirage/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Tirer au sort et envoyer les mails" }).click();
  await expect(page.getByText("Tirage effectué")).toBeVisible();

  // The meals can be turned on after the draw: everyone finds them on their page.
  await page.getByText("⚙️ Réglages").click();
  await page.getByLabel("Premier jour").fill(inDays(1));
  await page.getByLabel("Dernier jour").fill(inDays(2));
  await page.getByRole("button", { name: "Activer les repas sur ces dates" }).click();
  await expect(page.getByRole("link", { name: "🍽️ Ouvrir les repas" })).toBeVisible();

  // Alice has no account: her mail's link is all she needs.
  const link = await waitForLoggedUrl("Secret Santa link for alice@example.com:");
  const guestContext = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const guest = await guestContext.newPage();
  await guest.goto(link);
  await expect(guest.getByRole("heading", { name: "Salut Alice !" })).toBeVisible();
  await expect(guest.locator("main.santa-blanc")).toBeVisible();
  await guest.getByRole("button", { name: "🎁 Ouvrir mon cadeau" }).click();
  await expect(guest.getByText("Alice, tu offres ton cadeau à")).toBeVisible();
  const drawn = (await guest.getByRole("heading", { level: 1 }).textContent())!.trim();
  expect(["Chloé", "Dan"]).toContain(drawn); // never herself, never Bob

  await guest.getByLabel("Ta lettre au Père Noël").fill("Cher Père Noël, un bon livre.");
  await guest.getByRole("button", { name: "Envoyer ma lettre" }).click();
  await expect(guest.getByText("Bien reçue au pôle Nord")).toBeVisible();

  await guest.getByRole("link", { name: /Qu'est-ce qu'on mange/ }).click();
  await guest.getByRole("button", { name: "＋ J'apporte un plat" }).first().click();
  await guest.getByLabel("Le plat").fill("Bûche aux marrons");
  await guest.getByLabel("Nombre de parts").fill("8");
  await guest.getByRole("button", { name: "Ajouter le plat" }).click();
  await expect(guest.getByText("Bûche aux marrons").first()).toBeVisible();
  // It's also in « Ce que j'ai noté », at the top of the page.
  await expect(guest.getByRole("region", { name: "Ce que j'ai noté" })).toContainText("Bûche aux marrons");
  // « Retirer » asks first; « Garder le plat » leaves it there.
  await guest.getByRole("button", { name: "Retirer", exact: true }).first().click();
  const ask = guest.getByRole("dialog", { name: "Retirer « Bûche aux marrons » ?" });
  await expect(ask).toBeVisible();
  await ask.getByRole("button", { name: "Garder le plat" }).click();
  await expect(ask).toHaveCount(0);
  await expect(guest.getByRole("region", { name: "Ce que j'ai noté" })).toContainText("Bûche aux marrons");
  await guest.getByRole("tab", { name: "Qui est là" }).click();
  await guest.locator("td button").first().click();
  await expect(guest.locator("td button").first()).toHaveText("✓");
  await guestContext.close();

  // The organizer sees who opened their gift, not who drew whom — until they unmask it.
  await page.reload();
  await expect(page.getByText("ont ouvert leur cadeau")).toBeVisible();
  await expect(page.getByText(`Alice offre à ${drawn}`)).toBeHidden();
  const alice = page.getByRole("listitem").filter({ has: page.getByText("alice@example.com") });
  await alice.getByRole("button", { name: "Démasquer" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Oui, démasquer Alice" }).click();
  await expect(page.getByText(`Alice offre à ${drawn}`)).toBeVisible();
  await page.getByRole("button", { name: "J'ai vu, fermer" }).click();
  await expect(page.getByText("a regardé le tirage d'Alice")).toBeVisible();

  await page.getByRole("button", { name: "📦 Archiver" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Archiver", exact: true }).click();
  await expect(page).toHaveURL(/\/santa\/[A-Z0-9]{6}\/archive$/);
  // We land here from a redirect: on a cold build the button can show before it answers to clicks.
  const unmaskDraw = page.getByRole("button", { name: "🎭 Démasquer le tirage" });
  const aliceGave = page.getByRole("listitem").filter({ hasText: "Alice a offert à" });
  await expect(async () => {
    if (await unmaskDraw.isVisible()) await unmaskDraw.click({ timeout: 2_000 });
    await expect(aliceGave).toContainText(drawn, { timeout: 3_000 });
  }).toPass({ timeout: 30_000 });

  await page.getByRole("button", { name: "🎄 Refaire pour l'année suivante" }).click();
  await expect(page.getByRole("heading", { name: `Noël ${YEAR + 1}` })).toBeVisible();
  await expect(page.getByText(`Le tirage évitera de refaire celui de « Noël ${YEAR} »`)).toBeVisible();
  await expect(page.getByText("Alice et Bob ne peuvent pas se tirer")).toBeVisible();
  await expect(page.locator("main.santa-blanc")).toBeVisible();
});

/** Who gets in is tested against the database in modules/santa/data; here, the organizer's side and the form on the club's page. */
test("secret santa: the co-organization password", async ({ page }) => {
  await page.goto("/jeux/santa");
  await page.getByLabel("Nom du Secret Santa").fill("Noël du mot de passe");
  await page.getByRole("button", { name: "Organiser un Secret Santa" }).click();
  await expect(page).toHaveURL(/\/santa\/[A-Z0-9]{6}\/panneau$/);

  await expect(page.getByText("Déjà fermée : personne d'autre que toi et tes co-organisateurs")).toBeVisible();
  await page.getByLabel("Nouveau mot de passe de co-organisation").fill("sapin");
  await page.getByRole("button", { name: "Définir" }).click();
  await expect(page.getByText("Mot de passe défini. Un membre qui a le code")).toBeVisible();
  await page.getByRole("button", { name: "Retirer le mot de passe" }).click();
  await expect(page.getByText("Déjà fermée : personne d'autre que toi et tes co-organisateurs")).toBeVisible();

  await page.goto("/jeux/santa");
  await page.getByLabel("Code").fill("ZZZZZZ");
  await page.getByLabel("Mot de passe").fill("sapin");
  await page.getByRole("button", { name: "Co-organiser ce Secret Santa" }).click();
  await expect(page.getByText("Aucun Secret Santa ne porte ce code.")).toBeVisible();
  await expect(page.getByLabel("Code")).toHaveValue("ZZZZZZ");
});

/** A guest added by mail turns out to be a member: tied to her account, she keeps the name the family knows. */
test("secret santa: Marine, a guest, is tied to Kazya's account and finds her page in her own list", async ({ page, browser, baseURL }) => {
  await createTestMember("Kazya", "e2e-kazya@example.com");
  await page.goto("/jeux/santa");
  await page.getByLabel("Nom du Secret Santa").fill("Guillieux & cie");
  await page.getByRole("button", { name: "Organiser un Secret Santa" }).click();
  await expect(page).toHaveURL(/\/santa\/[A-Z0-9]{6}\/panneau$/);
  await addGuest(page, "Marine", "marine-famille@example.com");
  await addGuest(page, "Paul", "paul@example.com");
  await addGuest(page, "Zoé", "zoe@example.com");
  await page.getByRole("button", { name: /Lancer le tirage/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Tirer au sort et envoyer les mails" }).click();
  await expect(page.getByText("Tirage effectué")).toBeVisible();

  const marine = page.getByRole("listitem").filter({ has: page.getByText("Marine", { exact: true }) });
  await marine.getByRole("button", { name: "Associer à un compte" }).click();
  await page.getByLabel("Compte du club de Marine").selectOption({ label: "Kazya" });
  await marine.getByRole("button", { name: "Associer", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Associer au compte Kazya" }).click();
  await expect(page.getByText("Membre du club : Kazya")).toBeVisible();
  await expect(page.getByText("marine-famille@example.com")).toHaveCount(0);

  // Kazya, signed in: the Secret Santa is in her list, and her page still says « Marine ».
  const context = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const kazya = await context.newPage();
  await kazya.goto("/sign-in");
  await kazya.getByLabel("Ton adresse mail").fill("e2e-kazya@example.com");
  await kazya.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await kazya.goto(await waitForLoggedUrl("Magic link for e2e-kazya@example.com:"));
  await kazya.waitForURL((url) => !url.pathname.startsWith("/sign-in"));
  await kazya.goto("/jeux/santa");
  const card = kazya.locator("section").filter({ hasText: "Tu participes à" });
  await expect(card.getByText("Guillieux & cie")).toBeVisible();
  await card.getByRole("link", { name: "Voir ma page" }).first().click();
  await expect(kazya.getByRole("heading", { name: "Salut Marine !" })).toBeVisible();
  await context.close();
});
