import { test, expect } from "@playwright/test";
import { logLength, waitForLoggedCode, waitForLoggedUrl } from "./helpers/log";

/**
 * Member 1 is already signed in (see auth.setup.ts, the bootstrap path).
 * This exercises the other half of the identity chain every real new
 * member goes through: an existing member invites a fresh email, and that
 * invitation itself is what lets a brand-new person sign in — no password
 * ever exists in this app.
 */
test("an existing member invites a friend, who signs in through that invitation", async ({
  page,
  browser,
}) => {
  const friendEmail = "e2e-member2@example.com";

  await page.goto("/invite");
  await expect(page.getByText("membre #1")).toBeVisible();

  await page.getByLabel("Adresse mail à inviter").fill(friendEmail);
  await page.getByRole("button", { name: "Inviter", exact: true }).click();
  await expect(page.getByText("invitation envoyée.")).toBeVisible();

  // The invite form no longer surfaces the raw link in the page (see
  // InviteForm.tsx) — read it the same way auth.setup.ts reads magic
  // links, from sendMail's devFallbackMessage log line.
  const invitationUrl = await waitForLoggedUrl(`Invitation link for ${friendEmail}:`);

  // A genuinely separate person: a fresh context with no cookies, ignoring
  // the project's pre-authenticated storageState.
  const friendContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const friendPage = await friendContext.newPage();

  await friendPage.goto(invitationUrl);
  await expect(friendPage.getByLabel("Ton adresse mail")).toHaveValue(friendEmail);
  await friendPage.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  await expect(friendPage.getByText("Vérifie ta boîte mail")).toBeVisible();

  const magicLink = await waitForLoggedUrl(`Magic link for ${friendEmail}:`);
  await friendPage.goto(magicLink);

  await expect(friendPage).toHaveURL(/\/bienvenue/);
  await expect(friendPage.getByText("Bienvenue au CLHUB")).toBeVisible();

  // The invitation link kept as an icon: signed in, it leads home…
  await friendPage.goto(invitationUrl);
  await expect(friendPage).toHaveURL(/\/$/);
  await friendContext.close();

  // …signed out (an icon's own memory), to the sign-in with the address already there; and the
  // mail's six-digit code signs in right where it's typed.
  const iconContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const icon = await iconContext.newPage();
  await icon.goto(invitationUrl);
  await expect(icon).toHaveURL(/\/sign-in\?email=/);
  await expect(icon.getByLabel("Ton adresse mail")).toHaveValue(friendEmail);
  const since = logLength();
  await icon.getByRole("button", { name: "Recevoir mon lien de connexion" }).click();
  const code = await waitForLoggedCode(`Magic link for ${friendEmail}:`, since);
  await icon.getByLabel("Ou tape le code à 6 chiffres du mail").fill("000000");
  await icon.getByRole("button", { name: "Me connecter avec le code" }).click();
  await expect(icon.getByText(/Ce code ne marche pas/)).toBeVisible();
  await icon.getByLabel("Ou tape le code à 6 chiffres du mail").fill(code);
  await icon.getByRole("button", { name: "Me connecter avec le code" }).click();
  await expect(icon).toHaveURL(/\/bienvenue/);
  await expect(icon.getByText("Bienvenue au CLHUB")).toBeVisible();
  await iconContext.close();
});
