import { test, expect } from "@playwright/test";
import { Client } from "pg";
import { createTestMember } from "./helpers/db";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/** Les duels : on défie quelqu'un du club, on voit l'autre jouer en direct, on joue à son tour. Le second joueur est écrit en base. */
test("Duel au morpion : défier, être défié, jouer en direct, abandonner", async ({ page }) => {
  test.setTimeout(120_000);
  const stamp = Date.now();
  const zoe = `Zoé ${stamp}`;
  const { memberId: zoeId } = await createTestMember(zoe, `e2e-duel-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  try {
    const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;

    // L'arène a deux catégories, et « Duel » mène à la page des duels.
    await page.goto("/jeux/arene");
    await expect(page.getByRole("heading", { name: "Jeux collectifs" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Duel", exact: true })).toBeVisible();
    await page.getByRole("link", { name: /Morpion/ }).click();
    await expect(page).toHaveURL(/\/jeux\/arene\/duel/);

    // Je défie Zoé : elle est prévenue, et je peux retirer mon défi.
    await page.waitForTimeout(800); // hydration
    await page.getByLabel("Qui défier ?").selectOption({ label: zoe });
    await page.getByRole("button", { name: "Lancer le défi" }).click();
    await expect(page.getByTestId("duel-headline")).toHaveText(`En attente de ${zoe}…`);
    expect((await db.query("select count(*)::int as n from notification where member_id = $1 and kind = 'duel.invited'", [zoeId])).rows[0].n).toBe(1);
    await page.getByRole("button", { name: "Retirer le défi" }).click();
    await expect(page).toHaveURL(/\/jeux\/arene\/duel$/);
    expect((await db.query("select count(*)::int as n from duel where host_id = $1", [me])).rows[0].n).toBe(0);

    // Zoé me défie : la pastille de l'arène compte 1, et je relève le défi.
    const id = (await db.query("insert into duel (game, host_id, guest_id, status, state) values ('morpion', $1, $2, 'invited', $3) returning id", [zoeId, me, JSON.stringify({ cells: Array(9).fill(null), next: "X", line: null, over: false })])).rows[0].id as string;
    await page.goto("/jeux/arene");
    await expect(page.getByLabel("1 en attente de toi")).toBeVisible();
    await page.goto(`/jeux/duel/${id}`);
    await page.waitForTimeout(800);
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} te défie au morpion`);
    await page.getByRole("button", { name: "Relever le défi" }).click();
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} réfléchit…`); // c'est elle qui commence

    // Zoé joue (sur son téléphone) : mon écran se met à jour tout seul.
    const played = { cells: ["X", null, null, null, null, null, null, null, null], next: "O", line: null, over: false };
    await db.query("update duel set state = $2, turn_id = $3, version = version + 1 where id = $1", [id, JSON.stringify(played), me]);
    await expect(page.getByTestId("duel-headline")).toHaveText("À toi de jouer", { timeout: 15_000 });
    await expect(page.getByRole("gridcell", { name: "Case 1, croix" })).toBeVisible();

    // Je joue le centre : un coup sur une case prise est refusé, le mien passe la main.
    await expect(page.getByRole("gridcell", { name: "Case 1, croix" })).toBeDisabled();
    await page.getByRole("gridcell", { name: "Case 5, vide" }).click();
    await expect(page.getByRole("gridcell", { name: "Case 5, rond" })).toBeVisible();
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} réfléchit…`);
    expect((await db.query("select count(*)::int as n from notification where member_id = $1 and kind = 'duel.turn'", [zoeId])).rows[0].n).toBe(1);

    // J'abandonne, en deux temps : « Oui, abandonner » est un bouton à part.
    await page.getByRole("button", { name: "Abandonner la partie" }).click();
    await page.getByRole("button", { name: "Non, continuer" }).click();
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} réfléchit…`);
    await page.getByRole("button", { name: "Abandonner la partie" }).click();
    await page.getByRole("button", { name: "Oui, abandonner" }).click();
    await expect(page.getByTestId("duel-headline")).toHaveText("Tu as abandonné");
    await expect(page.getByRole("button", { name: "Proposer la revanche" })).toBeVisible();

    // La partie finie se retire de ma liste.
    await page.getByRole("button", { name: "Retirer cette partie de ma liste" }).click();
    await expect(page).toHaveURL(/\/jeux\/arene\/duel$/);
    expect((await db.query("select count(*)::int as n from duel where id = $1", [id])).rows[0].n).toBe(0);

    // Un tiers ne voit pas la partie des autres.
    const other = (await db.query("insert into duel (game, host_id, guest_id, status, state) values ('morpion', $1, $1, 'playing', '{}') returning id", [zoeId])).rows[0].id as string;
    await page.goto(`/jeux/duel/${other}`);
    await expect(page.getByTestId("duel-headline")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Abandonner|Relever|Retirer/ })).toHaveCount(0);
    await expect(page.getByText(/introuvable|n.existe pas|could not be found|404/i).first()).toBeVisible();
  } finally {
    await db.query("delete from notification where member_id = $1", [zoeId]);
    await db.query("delete from duel where host_id = $1 or guest_id = $1", [zoeId]);
    const u = (await db.query("select user_id from member where id = $1", [zoeId])).rows[0]?.user_id as string | undefined;
    await db.query("delete from member where id = $1", [zoeId]);
    if (u) await db.query('delete from "user" where id = $1', [u]);
    await db.end();
  }
});
