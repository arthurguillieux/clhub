import { test, expect } from "@playwright/test";

/**
 * Loups-garous › Scénarios spéciaux › la station témoin: the phone pilots the screen, the screen's
 * keyboard takes over without the network, and nobody sees it without an account. Rules are tested in
 * modules/loups/demo.
 */
test("station témoin: phone and screen together, then the keyboard alone, and closed to visitors", async ({ page, context, browser, baseURL }) => {
  test.setTimeout(240_000);
  const shots = process.env.DEMO_SHOTS;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/jeux/loups/scenarios");
  if (await page.getByLabel("Mot de passe du scénario").count()) {
    await page.getByLabel("Mot de passe du scénario").fill("ape26");
    await page.getByRole("button", { name: "Ouvrir le scénario" }).click();
  }
  await expect(page.getByRole("link", { name: /Ouvrir l.écran de la démo/ })).toHaveAttribute("href", "/scenario/demo/ecran");
  await page.getByRole("link", { name: "📱 Piloter la démo" }).click();
  await expect(page.getByRole("heading", { name: "STATION TÉMOIN" })).toBeVisible();
  await page.getByRole("button", { name: "Remettre la station à zéro" }).click();
  await page.getByRole("button", { name: "Remettre à zéro" }).click();

  const screen = await context.newPage();
  const errors: string[] = [];
  screen.on("pageerror", (e) => errors.push(e.message));
  await screen.setViewportSize({ width: 1920, height: 1080 });
  await screen.goto("/scenario/demo/ecran");
  await screen.getByRole("button", { name: /Lancer l.écran avec le son/ }).click();
  await expect(screen.getByRole("button", { name: /Lancer/ })).toHaveCount(0);

  let n = 0;
  const look = async (name: string, wait = 1800) => {
    if (!shots) return;
    await screen.waitForTimeout(wait);
    const fps = await screen.evaluate(() => new Promise<number>((done) => { let k = 0; const t0 = performance.now(); const f = () => (performance.now() - t0 > 1000 ? done(k) : (k++, requestAnimationFrame(f))); requestAnimationFrame(f); }));
    console.log(name, fps, "images/s");
    await screen.screenshot({ path: `${shots}/${String(++n).padStart(2, "0")}-${name}.png` });
  };
  /** The phone's gesture reaches the server, and the screen hears about it. */
  const tap = async (name: string | RegExp, says: RegExp, nth = 0) => {
    const heard = screen.waitForResponse(async (r) => r.url().includes("/api/scenario/demo/poll") && says.test(await r.text().catch(() => "")));
    await page.getByRole("button", { name }).nth(nth).click();
    await expect(page.getByText(/^À l’écran/)).toHaveText(says);
    await heard;
  };
  await look("noir");
  await tap("Entrer", /LA PORTE RÉSISTE/);
  await look("refus", 700);
  await tap(/Allumer la base/, /COURANT RÉTABLI/);
  await look("allume", 4500);
  await tap("Ouvrir", /OBSERVATOIRE : ACCÈS AUTORISÉ/);
  await look("porte", 700);
  // The observatory's door is open now: the next « Ouvrir » is the greenhouse's.
  await tap("Ouvrir", /SERRE : ACCÈS AUTORISÉ/);
  await tap("Entrer", /VOUS ENTREZ DANS LA SERRE/, 1);
  await look("serre", 3000);
  await tap(/3\. L’étagère/, /UNE LAMPE TORCHE/);
  await look("lampe", 2500);
  await tap(/Blizzard/, /LE BLIZZARD EST SUR NOUS/);
  await tap(/Voir tout le plan/, /RETOUR AU PLAN/);
  await look("blizzard", 3000);
  await tap(/Aurore/, /LE CIEL S’OUVRE/);
  await look("aurore", 4000);
  await tap(/Par le garage/, /MOUVEMENT DÉTECTÉ : GARAGE/);
  await look("intrusion", 5500);
  await tap(/C’était un manchot/, /C’EST UN MANCHOT/);
  await look("manchot", 3500);
  await tap("Faire disparaître", /PLUS AUCUN MOUVEMENT/);
  await page.getByLabel("Le texte à écrire à l’écran").fill("Qui vient nous aider à tout préparer ?");
  await tap("Afficher", /QUI VIENT NOUS AIDER/);
  await look("texte", 900);
  if (shots) await page.screenshot({ path: `${shots}/telephone.png`, fullPage: true });

  // The network lets go: the keyboard still does everything, on the spot.
  await context.setOffline(true);
  await screen.bringToFront();
  await screen.keyboard.press("4");
  await screen.keyboard.press("4");
  await screen.keyboard.press("f");
  await screen.keyboard.press("f");
  await look("clavier-refectoire", 2500);
  // Nothing from the server takes the screen back meanwhile; the phone, once heard again, leads.
  if (shots)
    for (const [key, name] of [["1", "obs"], ["3", "meteo"], ["5", "forage"], ["6", "garage"]] as const) {
      for (const k of name === "obs" ? [key] : [key, key]) await screen.keyboard.press(k);
      for (let i = 0; i < 3; i++) await screen.keyboard.press("f");
      await look(`salle-${name}`, 2200);
    }
  await context.setOffline(false);
  expect(errors).toEqual([]);

  // Without an account: neither the screen, nor its state.
  const visitor = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  expect((await visitor.request.get("/api/scenario/demo/poll")).status()).toBe(404);
  const stranger = await visitor.newPage();
  await stranger.goto("/scenario/demo/ecran");
  await expect(stranger).not.toHaveURL(/demo/);
  await visitor.close();
});
