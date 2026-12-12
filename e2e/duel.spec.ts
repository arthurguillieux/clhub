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
    await page.getByRole("link", { name: /Les duels/ }).click();
    await expect(page).toHaveURL(/\/jeux\/arene\/duel/);

    // Bilan : Zoé a déjà battu deux fois le membre du test et perdu une fois — on le lit en choisissant qui défier.
    const done = (winner: string) => db.query("insert into duel (game, host_id, guest_id, status, winner_id, state, finished_at) values ('morpion', $1, $2, 'done', $3, '{}', now())", [zoeId, me, winner]);
    await done(zoeId);
    await done(zoeId);
    await done(me);
    await page.goto("/jeux/arene/duel");
    await page.waitForTimeout(800);
    const row = page.getByRole("radio", { name: new RegExp(zoe) });
    await expect(row).toBeVisible();
    const card = page.locator("label", { has: row });
    await expect(card).toContainText("2 V · 1 D");
    await expect(card).toContainText("67 %");
    await expect(card).toContainText("entre vous : 1–2");
    await expect(card).toContainText("Le plus dangereux");

    // Je défie Zoé : elle est prévenue, et je peux retirer mon défi.
    await page.waitForTimeout(800); // hydration
    await row.check();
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
    // Retirée de MA liste seulement : la partie reste (Zoé la garde, et elle compte dans les bilans).
    const kept = (await db.query("select guest_hidden, host_hidden from duel where id = $1", [id])).rows[0];
    expect(kept).toMatchObject({ guest_hidden: true, host_hidden: false });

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

/** La bataille navale : placer sa flotte, viser, tirer. Zoé, l'adversaire, joue directement en base. */
test("Duel à la bataille navale : placer sa flotte, viser, tirer", async ({ page }) => {
  test.setTimeout(120_000);
  const stamp = Date.now();
  const zoe = `Zoé ${stamp}`;
  const { memberId: zoeId } = await createTestMember(zoe, `e2e-naval-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  try {
    const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
    // La flotte de Zoé, déjà posée : cinq navires sur les lignes 0, 2, 4, 6, 8.
    const fleet = [5, 4, 3, 3, 2].map((len, i) => ({ cells: Array.from({ length: len }, (_, k) => i * 20 + k) }));
    const state = { phase: "placing", fleets: { host: fleet, guest: null }, shots: { host: [], guest: [] }, next: "host", winner: null };
    const id = (await db.query("insert into duel (game, host_id, guest_id, status, state) values ('bataille', $1, $2, 'invited', $3) returning id", [zoeId, me, JSON.stringify(state)])).rows[0].id as string;

    await page.goto(`/jeux/duel/${id}`);
    await page.waitForTimeout(800);
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} te défie à la bataille navale`);
    await page.getByRole("button", { name: "Relever le défi" }).click();
    await expect(page.getByTestId("duel-headline")).toHaveText("Place ta flotte");

    // Je déplace un navire : je le choisis, puis je touche une case libre ; un navire qui en chevauche un autre est refusé.
    const mine = page.getByRole("grid", { name: "Ta flotte" });
    await mine.getByRole("gridcell", { name: /ligne 1, colonne 1 :/ }).click(); // le navire de 5
    await page.getByRole("button", { name: "Pivoter le navire" }).click(); // vers le bas, il heurterait le navire de 4 : refusé
    await expect(page.getByText(/ne peut pas pivoter ici/)).toBeVisible();
    await mine.getByRole("gridcell", { name: /ligne 10, colonne 8 :/ }).click(); // calé contre le bord, sur la dernière ligne
    await expect(mine.getByRole("gridcell", { name: /ligne 10, colonne 6 : navire de 5/ })).toBeVisible();
    await page.getByRole("button", { name: "Pivoter le navire" }).click(); // en bas à droite, il pivote vers le haut
    await expect(mine.getByRole("gridcell", { name: /ligne 6, colonne 6 : navire de 5/ })).toBeVisible();
    await page.getByRole("button", { name: "Mélanger" }).click();
    await expect(page.getByText(/ne tient pas ici|ne peut pas pivoter/)).toHaveCount(0);

    await page.getByRole("button", { name: "Flotte prête" }).click();
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} vise…`); // l'hôte tire le premier

    // Zoé tire dans l'eau (case 99) : c'est à moi. Elle ne me montre jamais sa flotte.
    await db.query("update duel set state = jsonb_set(jsonb_set(state, '{shots,host}', '[99]'), '{next}', '\"guest\"'), version = version + 1 where id = $1", [id]);
    await expect(page.getByTestId("duel-headline")).toHaveText("À toi de tirer", { timeout: 15_000 });
    const foe = page.getByRole("grid", { name: `Les eaux de ${zoe}` });
    await expect(foe.getByRole("gridcell", { name: /pas encore visée, navire/ })).toHaveCount(0); // rien de dévoilé
    await expect(page.getByRole("grid", { name: "Ta flotte" }).getByRole("gridcell", { name: /ligne 10, colonne 10 : .*(dans l'eau|touché|coulé)/ })).toBeVisible(); // la flotte est mélangée : la case est de l'eau ou un navire, mais elle est marquée

    // Je vise la case 1 (un navire de Zoé), je confirme : touché.
    await expect(page.getByRole("button", { name: "Touche une case pour viser" })).toBeDisabled();
    await foe.getByRole("gridcell", { name: /ligne 1, colonne 1 :/ }).click();
    await expect(foe.getByRole("gridcell", { name: /, visée$/ })).toBeVisible();
    await page.getByRole("button", { name: "Feu !" }).click();
    await expect(foe.getByRole("gridcell", { name: /ligne 1, colonne 1 : touché/ })).toBeVisible();
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} vise…`);
    expect((await db.query("select state->'shots'->'guest' as g from duel where id = $1", [id])).rows[0].g).toEqual([0]);
  } finally {
    await db.query("delete from notification where member_id = $1", [zoeId]);
    await db.query("delete from duel where host_id = $1 or guest_id = $1", [zoeId]);
    const u = (await db.query("select user_id from member where id = $1", [zoeId])).rows[0]?.user_id as string | undefined;
    await db.query("delete from member where id = $1", [zoeId]);
    if (u) await db.query('delete from "user" where id = $1', [u]);
    await db.end();
  }
});

/** Puissance 4 : on lâche un pion dans une colonne. */
test("Duel à Puissance 4 : lâcher un pion", async ({ page }) => {
  test.setTimeout(120_000);
  const stamp = Date.now();
  const zoe = `Zoé ${stamp}`;
  const { memberId: zoeId } = await createTestMember(zoe, `e2e-p4-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  try {
    const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
    const state = { cells: Array(42).fill(null), next: "R", line: null, over: false, last: null };
    const id = (await db.query("insert into duel (game, host_id, guest_id, status, state, turn_id) values ('puissance4', $1, $2, 'playing', $3, $1) returning id", [me, zoeId, JSON.stringify(state)])).rows[0].id as string;
    await page.goto(`/jeux/duel/${id}`);
    await page.waitForTimeout(800);
    await expect(page.getByTestId("duel-headline")).toHaveText("À toi de jouer");
    await expect(page.getByText("Tu joues les rouges")).toBeVisible();
    await page.getByRole("button", { name: "Colonne 4", exact: true }).click();
    await expect(page.getByTestId("duel-headline")).toHaveText(`${zoe} réfléchit…`);
    expect((await db.query("select state->'cells'->>38 as c from duel where id = $1", [id])).rows[0].c).toBe("R"); // tout en bas de la colonne 4
    await expect(page.getByRole("button", { name: "Colonne 4", exact: true })).toBeDisabled(); // pas à moi de jouer
  } finally {
    await db.query("delete from notification where member_id = $1", [zoeId]);
    await db.query("delete from duel where host_id = $1 or guest_id = $1", [zoeId]);
    const u = (await db.query("select user_id from member where id = $1", [zoeId])).rows[0]?.user_id as string | undefined;
    await db.query("delete from member where id = $1", [zoeId]);
    if (u) await db.query('delete from "user" where id = $1', [u]);
    await db.end();
  }
});

/** Perudo : ouvrir une table, lancer la partie, annoncer, contester. La seconde joueuse joue en base. */
test("Perudo : inviter, lancer, annoncer, dudo", async ({ page }) => {
  test.setTimeout(150_000);
  const stamp = Date.now();
  const zoe = `Zoé ${stamp}`;
  const { memberId: zoeId } = await createTestMember(zoe, `e2e-perudo-${stamp}@example.test`);
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  try {
    const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;

    // Choisir le Perudo ouvre la liste en cases à cocher (jusqu'à trois invités).
    await page.goto("/jeux/arene/duel");
    await page.waitForTimeout(800);
    await page.getByRole("radio", { name: /Perudo/ }).check();
    await page.getByRole("checkbox", { name: new RegExp(zoe) }).check();
    await page.getByRole("button", { name: "Ouvrir la table" }).click();
    await expect(page.getByTestId("perudo-headline")).toHaveText("Ta table de Perudo");
    expect((await db.query("select count(*)::int as n from notification where member_id = $1 and kind = 'perudo.invited'", [zoeId])).rows[0].n).toBe(1);
    await expect(page.getByRole("button", { name: "Lancer la partie" })).toBeDisabled(); // personne n'a encore rejoint
    const id = (await db.query("select id from perudo where host_id = $1", [me])).rows[0].id as string;

    // Zoé rejoint : le bouton s'allume tout seul.
    await db.query("update perudo_player set answer = 'joined' where perudo_id = $1 and member_id = $2", [id, zoeId]);
    await db.query("update perudo set version = version + 1 where id = $1", [id]);
    await expect(page.getByRole("button", { name: "Lancer la partie" })).toBeEnabled({ timeout: 15_000 });
    await page.getByRole("button", { name: "Lancer la partie" }).click();
    await expect(page.getByTestId("perudo-headline")).toHaveText("À toi d'ouvrir la manche");

    // Des dés connus : je n'ai aucun 6, Zoé en a deux et un as.
    const base = { seats: 2, dice: [[2, 2, 3, 4, 5], [6, 6, 1, 2, 3]], turn: 0, bid: null, round: 1, last: null, over: false, winner: null };
    await db.query("update perudo set state = $2, version = version + 1 where id = $1", [id, JSON.stringify(base)]);
    await page.reload();
    await page.waitForTimeout(800);
    await expect(page.getByRole("group", { name: "Valeur annoncée" })).toBeVisible();
    // Un as ne peut pas ouvrir la manche ; une annonce permise passe la main à Zoé.
    await page.getByRole("button", { name: "Valeur : as (joker)" }).click();
    await expect(page.getByText(/n'ouvre pas la manche sur des as/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Annoncer" })).toBeDisabled();
    await page.getByRole("button", { name: "Valeur 3" }).click();
    await page.getByRole("button", { name: "Annoncer" }).click();
    await expect(page.getByTestId("perudo-headline")).toHaveText(`${zoe} réfléchit…`);

    // Zoé surenchérit à « 3 × 6 » (il y en a 3 avec l'as) : je conteste, et l'annonce tient.
    const bidding = { ...base, bid: { seat: 1, qty: 3, face: 6 }, turn: 0 };
    await db.query("update perudo set state = $2, version = version + 1 where id = $1", [id, JSON.stringify(bidding)]);
    await expect(page.getByTestId("perudo-headline")).toHaveText("À toi : surenchérir ou contester", { timeout: 15_000 });
    await expect(page.getByTestId("perudo-bid")).toBeVisible();
    await page.getByRole("button", { name: "Dudo !" }).click();
    await expect(page.getByText(/Tu penses que .* bluffe/)).toBeVisible(); // confirmation avant de contester
    await page.getByRole("button", { name: "Non, je réfléchis" }).click();
    await page.getByRole("button", { name: "Dudo !" }).click();
    await page.getByRole("button", { name: "Oui, dudo !" }).click();
    await expect(page.getByTestId("perudo-last")).toContainText("l'annonce tenait");
    await expect(page.getByTestId("perudo-last")).toContainText("Il y en avait 3");
    await expect(page.getByTestId("perudo-headline")).toHaveText("À toi d'ouvrir la manche"); // le perdant ouvre
    const after = (await db.query("select state from perudo where id = $1", [id])).rows[0].state as { dice: number[][]; round: number };
    expect(after.dice[0]).toHaveLength(4); // j'ai perdu un dé
    expect(after.dice[1]).toHaveLength(5);
    expect(after.round).toBe(2);
  } finally {
    await db.query("delete from notification where member_id = $1", [zoeId]);
    await db.query("delete from perudo where host_id = $1 or id in (select perudo_id from perudo_player where member_id = $1)", [zoeId]);
    await db.query("delete from perudo where host_id = (select m.id from member m join \"user\" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1)");
    const u = (await db.query("select user_id from member where id = $1", [zoeId])).rows[0]?.user_id as string | undefined;
    await db.query("delete from member where id = $1", [zoeId]);
    if (u) await db.query('delete from "user" where id = $1', [u]);
    await db.end();
  }
});
