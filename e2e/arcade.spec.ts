import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/** La borne d'arcade: the hub, the boards (all-time and this week), and a game running to its end. */
test("the arcade: boards and games", async ({ page }) => {
  const stamp = Date.now();
  const rival = `Rival ${stamp}`;
  const { memberId: rivalId } = await createTestMember(rival, `e2e-arcade-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  try {
    const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
    // The rival's score is old (not this week); mine is fresh. The scores are huge so they top any leftover.
    await db.query("insert into arcade_score (game, member_id, score, created_at) values ('casse-briques', $1, 59000, now() - interval '20 days'), ('casse-briques', $2, 58000, now())", [rivalId, me]);

    // Hub: every game on one screen; choosing one shows the club's podium.
    await page.goto("/jeux/arcade");
    for (const name of ["Snake in a boot", "La Tonte", "Casse-briques", "Ça sent le Pathé", "Fin de mois difficile", "2048", "Saute-nuages", "La Course du Dindon de Noël", "Le Pigeon", "Un service à l'Espiègle", "Shoot'Em Up !", "Beat Your Dindon", "Une journée à l'hôpital", "À l'antenne !"]) await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
    await page.waitForTimeout(1000); // hydration
    await page.getByRole("button", { name: "Casse-briques", exact: true }).click();
    await expect(page.getByText(rival).first()).toBeVisible();
    await expect(page.getByText(/59\s000 pts/).first()).toBeVisible();
    const chosen = page.getByRole("region", { name: "Le jeu choisi" });
    await expect(chosen.getByRole("link", { name: "Les 10 meilleurs" })).toHaveAttribute("href", "/jeux/arcade/casse-briques#classements");
    await page.getByRole("button", { name: "Au hasard" }).click();
    await expect(chosen.getByRole("heading", { name: "Casse-briques" })).toHaveCount(0);
    // The looks wait for a score on every game.
    await expect(page.getByText("un score sur chaque jeu pour les débloquer")).toBeVisible();
    // The old code, played on the deck: joystick up up down down left right left right, then B and A.
    const stick = page.getByRole("button", { name: "Joystick" });
    const box = (await stick.boundingBox())!;
    const side = { up: [box.width / 2, 4], down: [box.width / 2, box.height - 4], left: [4, box.height / 2], right: [box.width - 4, box.height / 2] } as const;
    for (const way of ["up", "up", "down", "down", "left", "right", "left", "right"] as const) await stick.click({ position: { x: side[way][0], y: side[way][1] } });
    await page.getByRole("button", { name: "Bouton B" }).click();
    await page.getByRole("button", { name: "Bouton A" }).click();
    await expect(page.getByRole("dialog", { name: "Le défouloir" })).toBeVisible();
    await page.getByRole("dialog", { name: "Le défouloir" }).getByRole("button", { name: "Quitter" }).click();
    // A second touch on the chosen tile starts the game.
    await page.getByRole("button", { name: "La Tonte" }).click();
    await page.getByRole("button", { name: "La Tonte" }).click();
    await page.waitForURL("**/jeux/arcade/demineur");

    // Boards: all-time has the rival first; this week only me.
    await page.goto("/jeux/arcade/casse-briques");
    const allTime = page.locator("div", { has: page.getByRole("heading", { name: "Meilleurs scores" }) }).last();
    await expect(allTime.getByText(rival)).toBeVisible();
    const week = page.locator("div", { has: page.getByRole("heading", { name: "Cette semaine" }) }).last();
    await expect(week.getByText(rival)).toHaveCount(0);
    await expect(week.getByText("e2e-member1")).toBeVisible();

    // The snake runs into the wall: game over, and a button to try again.
    await page.goto("/jeux/arcade/serpent");
    await expect(page.getByText("Appuie sur une flèche")).toBeVisible();
    await page.waitForTimeout(1000); // hydration
    await page.keyboard.press("ArrowRight");
    await expect(page.getByText("Trait raté !")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Rejouer" }).click();
    await expect(page.getByText("Appuie sur une flèche")).toBeVisible();

    // Minesweeper: the first click is safe and opens something.
    await page.goto("/jeux/arcade/demineur");
    await page.getByRole("gridcell").nth(40).click();
    await expect(page.getByRole("gridcell", { name: "case fermée" })).not.toHaveCount(81);
    await expect(page.getByText("La taupe !")).toHaveCount(0);

    // A tap on an iPhone: the press says "touch", but the click that follows says "mouse". It must still answer.
    await page.goto("/jeux/arcade/demineur");
    await page.getByRole("gridcell").nth(40).evaluate((el) => {
      el.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
      el.dispatchEvent(new PointerEvent("click", { pointerType: "mouse", detail: 1, bubbles: true }));
    });
    await expect(page.getByRole("gridcell", { name: "case fermée" })).not.toHaveCount(81);

    // A finger held on a square plants a stake (the phone's right click); a quick tap still opens it; a held finger that slides doesn't.
    await page.goto("/jeux/arcade/demineur");
    const touch = (i: number, type: string, extra: Record<string, number> = {}) =>
      page.getByRole("gridcell").nth(i).evaluate((el, a) => el.dispatchEvent(new PointerEvent(a.type, { pointerType: "touch", bubbles: true, clientX: 10, clientY: 10, ...a.extra })), { type, extra });
    await page.waitForTimeout(800); // hydration
    await touch(10, "pointerdown");
    await page.waitForTimeout(700);
    await touch(10, "pointerup");
    await page.getByRole("gridcell").nth(10).evaluate((el) => el.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }))); // the click some phones send after a long press
    await expect(page.getByRole("gridcell", { name: "piquet" })).toHaveCount(1);
    await expect(page.getByRole("gridcell", { name: "case fermée" })).toHaveCount(80);
    await touch(20, "pointerdown");
    await touch(20, "pointermove", { clientX: 40 });
    await page.waitForTimeout(700);
    await touch(20, "pointerup");
    await expect(page.getByRole("gridcell", { name: "piquet" })).toHaveCount(1); // slid away: no stake there
    await page.waitForTimeout(700);
    await touch(10, "pointerdown");
    await page.waitForTimeout(700);
    await touch(10, "pointerup"); // a second long press pulls the stake back out
    await expect(page.getByRole("gridcell", { name: "piquet" })).toHaveCount(0);

    // Ça sent le Pathé and the breakout open on their screens.
    await page.goto("/jeux/arcade/glouton");
    await expect(page.getByLabel("La salle de cinéma")).toBeVisible();
    await page.goto("/jeux/arcade/casse-briques");
    await expect(page.getByLabel("Écran du casse-briques")).toBeVisible();
    // Both records stand above the screen, and « Mes scores » keeps mine below.
    const records = page.getByLabel("Les records");
    await expect(records.getByText(/58\s000 pts/)).toBeVisible();
    await expect(records.getByText(rival)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Mes scores" })).toBeVisible();
    await expect(page.getByText("Mon record")).toBeVisible();

    // Fin de mois difficile: launch, drop lines until the sheet is full, then the end screen.
    await page.goto("/jeux/arcade/demenagement");
    await expect(page.getByLabel("Le bulletin")).toBeVisible();
    await page.waitForTimeout(1000); // hydration
    await page.getByRole("button", { name: "Lancer" }).click();
    // Pause: the key stops the game behind a curtain, the button resumes it.
    await page.keyboard.press("p");
    await expect(page.getByRole("button", { name: "Reprendre" })).toBeVisible();
    await page.getByRole("button", { name: "Reprendre" }).click();
    await expect(page.getByRole("button", { name: "Reprendre" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    for (let i = 0; i < 30; i++) await page.keyboard.press("Enter");
    await expect(page.getByText("Paie en retard")).toBeVisible({ timeout: 15_000 });
    // The score went through the stable route and was recorded.
    await expect(page.getByText(/Score enregistré|RECORD|N°1/i).first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Rejouer" }).click();
    await expect(page.getByText("C’est le 25 : on clôture")).toBeVisible();

    // Un service à l'Espiègle: opening, then « Chaud devant ! ».
    await page.goto("/jeux/arcade/buffet");
    await page.waitForTimeout(1000); // hydration
    await expect(page.getByRole("button", { name: "Chaud !" })).toBeDisabled();
    // the score is on the screen from the start, like in the other games
    await expect(page.getByTestId("espiegle-score")).toHaveText("0");
    await page.getByRole("button", { name: "Ouvrir le restaurant" }).click();
    await page.getByRole("button", { name: "Chaud !" }).click();
    await expect(page.getByRole("button", { name: /Chaud !, prêt dans/ })).toBeVisible();
    // Its rules changed: a score from a page still running the old ones is refused, a current one is kept.
    const post = (rules?: number) => page.request.post("/api/arcade/score", { data: { game: "buffet", score: 123, clientId: crypto.randomUUID(), rules } });
    expect((await post(2)).status()).toBe(400);
    expect((await post(3)).ok()).toBe(true);

    await page.goto("/jeux/arcade/nimporte-quoi");
    await expect(page.getByText(/introuvable|not found|404/i)).toBeVisible();
  } finally {
    await db.query("delete from arcade_score where member_id = $1 or score in (59000, 58000)", [rivalId]);
    await db.query("delete from arcade_score where game = 'demenagement' and member_id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)");
    await db.query("delete from arcade_score where score = 58000");
    await db.query("delete from arcade_score where game = 'buffet' and score = 123");
    await db.query("delete from activity where subject_ref = 'arcade:buffet' and (payload->>'score')::int = 123");
    await db.query("delete from activity where kind = 'arcade.record' and (payload->>'score')::int in (59000, 58000)");
    await db.query("delete from notification where member_id = $1", [rivalId]);
    await db.end();
  }
});
