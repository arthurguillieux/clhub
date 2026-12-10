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

    // Hub: the five cartridges, with the club's record on Casse-briques.
    await page.goto("/jeux/arcade");
    for (const name of ["Snake in a boot", "La Tonte", "Casse-briques", "Ça sent le Pathé", "Fin de mois difficile", "2048", "Saute-nuages", "La Course du Dindon de Noël", "Le Pigeon", "Un service à l'Espiègle", "Shoot'Em Up !", "Beat Your Dindon", "Une journée à l'hôpital", "À l'antenne !"]) await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(rival).first()).toBeVisible();
    await expect(page.getByText(/59\s000 pts/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Les 10 meilleurs" })).toHaveCount(14);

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

    // Ça sent le Pathé and the breakout open on their screens.
    await page.goto("/jeux/arcade/glouton");
    await expect(page.getByLabel("La salle de cinéma")).toBeVisible();
    await page.goto("/jeux/arcade/casse-briques");
    await expect(page.getByLabel("Écran du casse-briques")).toBeVisible();
    // « Mes scores » shows my own record to beat.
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
