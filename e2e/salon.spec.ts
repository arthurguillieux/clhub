import { test, expect } from "@playwright/test";
import { dailySeed, inverse, moveName, scrambleOf } from "../src/modules/salon/domain/cube";
import { canPour, makeFlacons, solve } from "../src/modules/salon/domain/flacons";
import { freshDeck, type Game } from "../src/modules/salon/domain/solitaire";
import { newSudoku } from "../src/modules/salon/domain/sudoku";
import { makeSouris, positionsOf, slideRange } from "../src/modules/salon/domain/souris";

/** Le salon du Clhub: reached from « Jouer », calm and with no score anywhere. */
test("Le salon: from Jouer to the two games, and no clock nor ranking", async ({ page }) => {
  await page.goto("/jouer");
  await page.getByRole("link", { name: /Le salon du Clhub/ }).click();
  await expect(page.getByRole("heading", { name: "Le salon du Clhub" })).toBeVisible();
  await expect(page.getByRole("link", { name: /La pelote de laine/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Rubik’s Clhub/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /La souris/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Les flacons/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Le solitaire/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Le sudoku/ })).toBeVisible();
  await expect(page.getByText(/classement/i).first()).toBeVisible(); // « pas de classement »: said, not shown
  // The arcade no longer has the cube.
  await page.goto("/jeux/arcade");
  await expect(page.getByRole("button", { name: "Le Cube", exact: true })).toHaveCount(0);
});

/** Rubik’s Clhub: the tutorial, then the day's shuffle solved by playing it backwards. Nothing is saved. */
test("Rubik’s Clhub: learn, then solve the day's cube at one's own pace", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/jeux/salon/rubik");
  await expect(page.getByLabel("Le cube")).toBeVisible();
  await page.waitForTimeout(1500); // hydration

  await page.getByRole("button", { name: /Apprendre/ }).click();
  await expect(page.getByText("Découvrir le cube")).toBeVisible();
  await page.getByRole("button", { name: "Montre-moi" }).click();
  await expect(page.getByRole("button", { name: "Revoir" })).toBeVisible({ timeout: 10_000 });
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: /Suite/ }).click();
  await expect(page.getByText("Finir", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Le cube du jour" }).click();

  await page.getByRole("button", { name: "Mélanger le cube" }).click();
  await expect(page.getByRole("group", { name: "Quarts de tour" })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(400);
  for (const m of inverse(scrambleOf(dailySeed(new Date())))) {
    const key = moveName(m)[0]!.toLowerCase();
    await page.keyboard.press(m.turns < 0 ? `Shift+${key}` : key);
    await page.waitForTimeout(40);
  }
  await expect(page.getByText("Résolu, bravo")).toBeVisible({ timeout: 30_000 });
  // no clock, no score
  await expect(page.getByTestId("cube-time")).toHaveCount(0);
  await expect(page.getByText(/Score enregistré|RECORD/)).toHaveCount(0);
  await page.getByRole("button", { name: "Remélanger" }).click();
  await expect(page.getByText("Résolu, bravo")).toBeHidden();
});

/** La pelote de laine: a blocked thread trembles and stays, a free one leaves, and the board ends up empty. */
test("La pelote de laine: pull every free thread until none is left", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/jeux/salon/pelote");
  await page.waitForTimeout(1200); // hydration
  const left = page.getByTestId("pelote-left");
  const total = Number(await left.textContent());
  expect(total).toBeGreaterThanOrEqual(5);

  // A blocked thread does not leave.
  const blocked = page.locator('[data-thread][data-free="false"]').first();
  await expect(blocked).toBeVisible();
  await blocked.dispatchEvent("click");
  await expect(left).toHaveText(String(total));

  // Undo needs something to undo; the hint lights a free thread.
  await page.getByRole("button", { name: "Un indice" }).click();

  // Pull free threads one after the other until the board is empty.
  for (let i = 0; i < total; i++) {
    const free = page.locator('[data-thread][data-free="true"]').first();
    await expect(free).toBeVisible();
    await free.dispatchEvent("click");
    await expect(left).toHaveText(String(total - i - 1), { timeout: 5_000 });
    await page.waitForTimeout(60);
  }
  await expect(page.getByText("Pelote dénouée")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Pelote suivante" }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 2");
  // the progress is kept on this device
  await page.reload();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 2");
});

/** A pelote that is untangled stays untangled, and the way to the first one not done is a single button. */
test("La pelote de laine: a done pelote stays done, and one button goes to the next one to do", async ({ page }) => {
  const fortyDone = JSON.stringify({ cur: 1, done: Array.from({ length: 40 }, (_, i) => i + 1), runs: {} });
  await page.addInitScript((v) => {
    if (!localStorage.getItem("salon-pelote-v2")) localStorage.setItem("salon-pelote-v2", v);
  }, fortyDone);
  await page.goto("/jeux/salon/pelote");
  // pelote 1 is done: it shows as untangled, not as a new game
  await expect(page.getByText("Pelote dénouée")).toBeVisible();
  // go to another pelote and come back: it is still untangled
  await page.getByRole("button", { name: "Aller à la pelote d’après" }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 2");
  await page.getByRole("button", { name: "Aller à la pelote d’avant" }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 1");
  await expect(page.getByText("Pelote dénouée")).toBeVisible();
  // straight to the first one not done
  await page.getByRole("button", { name: "Choisir une pelote" }).click();
  await page.getByRole("button", { name: /Aller à la prochaine à faire : la 41/ }).click();
  await expect(page.getByTestId("pelote-level")).toHaveText("Pelote 41");
  await expect(page.getByText("Pelote dénouée")).toHaveCount(0);
  // redoing a done pelote starts it again, and it is no longer done
  await page.getByRole("button", { name: "Choisir une pelote" }).click();
  await page.getByRole("button", { name: "Pelote 1, dénouée" }).click();
  await page.getByRole("button", { name: "La refaire" }).click();
  await expect(page.getByText("Pelote dénouée")).toHaveCount(0);
  await expect(page.getByTestId("pelote-left")).not.toHaveText("0");
  await page.getByRole("button", { name: "Choisir une pelote" }).click();
  await expect(page.getByRole("button", { name: /Aller à la prochaine à faire : la 1$/ })).toBeVisible();
});

/** "Tout voir" gives the whole pelote back after a zoom: it fits the visible area, in width and in height. */
test("La pelote de laine: « Tout voir » fits the whole pelote after a zoom", async ({ page }) => {
  await page.goto("/jeux/salon/pelote");
  const area = page.getByTestId("pelote-view");
  const board = area.locator("svg");
  const size = async () => (await board.boundingBox())!;
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Zoomer", exact: true }).click();
  const zoomed = await size();
  await page.getByRole("button", { name: "Tout voir" }).click();
  await expect.poll(async () => (await size()).width).toBeLessThan(zoomed.width);
  const fitted = await size();
  const visible = (await area.boundingBox())!;
  expect(fitted.width).toBeLessThanOrEqual(visible.width);
  expect(fitted.height).toBeLessThanOrEqual(visible.height);
});

/** La souris: a block slides (by keyboard here), the level can be started over, and the next one stays closed until this one is done. */
test("La souris: slide a block, start over, next level closed", async ({ page }) => {
  const { n, blocks } = makeSouris(1);
  const pos = positionsOf(blocks);
  const i = blocks.findIndex((_, k) => k > 0 && slideRange(n, blocks, pos, k)[1] > slideRange(n, blocks, pos, k)[0]);
  const b = blocks[i]!;
  const [lo, hi] = slideRange(n, blocks, pos, i);
  const go = pos[i]! < hi ? 1 : -1;
  await page.goto("/jeux/salon");
  await page.getByRole("link", { name: /La souris/ }).click();
  await expect(page.getByRole("heading", { name: "La souris" })).toBeVisible();
  await expect(page.getByText("Niveau 1", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Niveau suivant" })).toBeDisabled();
  await page.waitForTimeout(1000); // hydration
  const slider = page.getByRole("slider").nth(i);
  await slider.focus();
  await page.keyboard.press(b.h ? (go === 1 ? "ArrowRight" : "ArrowLeft") : go === 1 ? "ArrowDown" : "ArrowUp");
  await expect(slider).toHaveAttribute("aria-valuenow", String(pos[i]! + go));
  expect(lo).toBeLessThanOrEqual(hi);
  // It asks first: nothing would bring back what was done.
  await page.getByRole("button", { name: "Recommencer" }).click();
  await page.getByRole("button", { name: "Continuer ma partie" }).click();
  await expect(slider).toHaveAttribute("aria-valuenow", String(pos[i]! + go));
  await page.getByRole("button", { name: "Recommencer" }).click();
  await page.getByRole("button", { name: "Recommencer le niveau" }).click();
  await expect(slider).toHaveAttribute("aria-valuenow", String(pos[i]));
  // The hard one: a bigger board, with its own levels.
  await page.getByRole("link", { name: "Difficile" }).click();
  await expect(page.getByText("Ici la grille est plus grande")).toBeVisible();
  await expect(page.getByRole("slider")).toHaveCount(makeSouris(1, "hard").blocks.length);
  await expect(page.getByRole("slider", { name: "La souris" })).toHaveAttribute("aria-valuemax", "6");
  await page.screenshot({ path: "test-results/souris-difficile.png", fullPage: true });
});

/** Les flacons: pour, undo, restart; the levels add flasks and shelves. */
test("Les flacons: pour one flask into another, take it back", async ({ page }) => {
  const t = makeFlacons(1);
  let move: [number, number] | null = null;
  for (let from = 0; from < t.length && !move; from++) for (let to = 0; to < t.length && !move; to++) if (canPour(t, from, to) && t[from]!.length > 0) move = [from, to];
  expect(move).not.toBeNull();
  await page.goto("/jeux/salon/flacons");
  await expect(page.getByRole("heading", { name: "Les flacons" })).toBeVisible();
  await expect(page.getByText("4 couleurs · 6 flacons sur 1 étagère")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Flacon \d/ })).toHaveCount(6);
  await page.waitForTimeout(1000); // hydration
  await expect(page.getByRole("button", { name: "Un coup en arrière" })).toBeDisabled();
  await page.getByRole("button", { name: `Flacon ${move![0] + 1}` }).click();
  await page.getByRole("button", { name: `Flacon ${move![1] + 1}` }).click();
  // The pour is played: the flask leans over the other one, the stream runs, then everything settles; it can be taken back at once.
  await page.waitForTimeout(700);
  await page.screenshot({ path: "test-results/flacons-versement.png" });
  await page.getByRole("button", { name: "Un coup en arrière" }).click();
  await expect(page.getByRole("button", { name: "Un coup en arrière" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Niveau suivant" })).toBeDisabled(); // level 2 is not open yet
});

/** Followed step by step, the way out leads to the end without ever waiting for the liquid; the nudges, three a level, show its beginning. */
test("Les flacons: three nudges, then to the end without waiting", async ({ page }) => {
  await page.goto("/jeux/salon/flacons");
  await page.waitForTimeout(1000); // hydration
  const flasks = page.getByRole("button", { name: /^Flacon \d/ });
  // Starting the level over brings them back.
  await page.getByRole("button", { name: "Coup de pouce (3)" }).click();
  await flasks.nth(solve(makeFlacons(1))![0]![1]).dispatchEvent("click");
  await expect(page.getByRole("button", { name: "Coup de pouce (2)" })).toBeVisible();
  await page.getByRole("button", { name: "Recommencer" }).click();
  await page.getByRole("button", { name: "Recommencer le niveau" }).click();
  const began = Date.now();
  let pours = 0;
  for (const [from, to] of solve(makeFlacons(1))!) {
    if (pours < 3) {
      await page.getByRole("button", { name: `Coup de pouce (${3 - pours})` }).click();
      await expect(page.getByText("Verse le flacon choisi dans celui qui est entouré.")).toBeVisible();
      await expect(flasks.nth(to)).toHaveAccessibleName(/à remplir/);
    } else await flasks.nth(from).dispatchEvent("click"); // even behind another one that is pouring
    await flasks.nth(to).dispatchEvent("click");
    pours++;
    if (pours === 3) {
      // None left.
      await expect(page.getByRole("button", { name: "Plus de coup de pouce" })).toBeDisabled();
    }
    expect(pours).toBeLessThan(40);
    if (pours === 4) {
      // Starting again asks first; going on loses nothing.
      await page.getByRole("button", { name: "Recommencer" }).click();
      await expect(page.getByText("Tes 4 versements seront perdus.")).toBeVisible();
      await page.screenshot({ path: "test-results/flacons-recommencer.png", fullPage: true });
      await page.getByRole("button", { name: "Continuer ma partie" }).click();
      await expect(page.getByText("Tes 4 versements seront perdus.")).toHaveCount(0);
    }
  }
  // Asked for quicker than they could be played one after the other.
  expect(Date.now() - began).toBeLessThan(pours * 1380 + 1500);
  await expect(page.getByText("Chaque couleur a trouvé son flacon")).toBeVisible({ timeout: 40_000 });
  await page.getByRole("button", { name: "Niveau suivant", exact: true }).last().click();
  await expect(page.getByText("6 couleurs · 8 flacons sur 2 étagères")).toBeVisible();
});

/** A saved solitaire game: the given cards where asked, everything else in the stock. */
function savedGame(opts: { tab?: [number, number][][]; waste?: [number, number][]; found?: [number, number][][]; draw?: 1 | 3 }) {
  const used = new Set<number>();
  const take = ([s, r]: [number, number]) => {
    used.add(s * 13 + r);
    return { s, r };
  };
  const tableau = Array.from({ length: 7 }, (_, p) => (opts.tab?.[p] ?? []).map((c) => ({ ...take(c), up: true })));
  const waste = (opts.waste ?? []).map(take);
  const foundations = Array.from({ length: 4 }, (_, f) => (opts.found?.[f] ?? []).map(take));
  const stock = freshDeck().filter((c) => !used.has(c.s * 13 + c.r));
  const game: Game = { seed: 42, draw: opts.draw ?? 1, tableau, foundations, stock, waste } as Game;
  return JSON.stringify({ game, hist: [] });
}

/** Le solitaire: a first deal, a move, a quick move up, the stock, a step back, and the end. */
test("Le solitaire: deal, move, go up, draw, step back, finish", async ({ page }) => {
  await page.goto("/jeux/salon/solitaire");
  await page.evaluate(() => window.localStorage.removeItem("salon-solitaire-v1"));
  await page.reload();
  await expect(page.getByRole("heading", { name: "Le solitaire" })).toBeVisible();
  await expect(page.getByRole("button", { name: /, colonne \d/ })).toHaveCount(7); // one face-up card per pile
  await page.screenshot({ path: "test-results/solitaire-donne.png", fullPage: true });

  // A prepared game: the 5♠ goes on the 6♥, the A♥ goes up with two taps.
  const game = savedGame({ tab: [[[1, 6]], [[0, 5]]], waste: [[1, 1]] });
  await page.evaluate((g) => window.localStorage.setItem("salon-solitaire-v1", g), game);
  await page.reload();
  await page.getByRole("button", { name: "5 de pique, colonne 2" }).click();
  await page.getByRole("button", { name: "6 de cœur, colonne 1" }).click();
  await expect(page.getByRole("button", { name: "Colonne 2, vide" })).toBeVisible();
  await expect(page.getByRole("button", { name: "5 de pique, colonne 1" })).toBeVisible();

  await page.getByRole("button", { name: "Défausse : as de cœur" }).click();
  await page.getByRole("button", { name: "Défausse : as de cœur" }).click();
  await expect(page.getByRole("button", { name: "Pile des cœurs : as de cœur" })).toBeVisible();

  await page.getByRole("button", { name: "Un coup en arrière" }).click();
  await expect(page.getByRole("button", { name: "Défausse : as de cœur" })).toBeVisible();

  // The stock: a card goes to the waste, and the stock counts down.
  await page.getByRole("button", { name: /^Piocher \(\d+ cartes? dans la pioche\)/ }).click();
  await expect(page.getByRole("button", { name: /^Défausse : / })).toBeVisible();
  await page.getByRole("button", { name: "Piocher 3 cartes" }).click();
  await expect(page.getByRole("button", { name: "Piocher 3 cartes" })).toHaveAttribute("aria-pressed", "true");

  // Kept on the device.
  await page.reload();
  await expect(page.getByRole("button", { name: "5 de pique, colonne 1" })).toBeVisible();
});

test("Le solitaire: « Tout monter » ends a game that is only a matter of going up", async ({ page }) => {
  await page.goto("/jeux/salon/solitaire");
  const piles = [0, 1, 2, 3].map((s) => Array.from({ length: 13 }, (_, k) => [s, 13 - k] as [number, number]));
  await page.evaluate((g) => window.localStorage.setItem("salon-solitaire-v1", g), savedGame({ tab: piles }));
  await page.reload();
  await page.getByRole("button", { name: "Tout monter" }).click();
  // The cards go up one after the other, each one visibly: it takes a few seconds.
  await expect(page.getByText("Toutes les cartes sont montées")).toBeVisible({ timeout: 25_000 });
  // The win is celebrated: a small window, with its two buttons.
  await expect(page.getByRole("dialog", { name: "Bravo" })).toBeVisible();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "test-results/solitaire-fin.png", fullPage: true });
  await page.getByRole("dialog", { name: "Bravo" }).getByRole("button", { name: "Voir la table" }).click();
  await expect(page.getByRole("dialog", { name: "Bravo" })).toHaveCount(0);
  await page.getByRole("button", { name: "Nouvelle donne" }).click();
  await expect(page.getByRole("button", { name: /, colonne \d/ })).toHaveCount(7);
  await page.getByRole("button", { name: "Un coup en arrière" }).click();
  await expect(page.getByText("Toutes les cartes sont montées")).toBeVisible();
});

test("Le solitaire: a card that goes up frees the others, which follow by themselves; Ctrl+Z takes it all back", async ({ page }) => {
  await page.goto("/jeux/salon/solitaire");
  // A♥ on column 1, then 2♥ and 3♥ under nothing: A♥ goes up by a double tap, 2♥ (column 2) and 3♥ (column 3) follow on their own.
  await page.evaluate((g) => window.localStorage.setItem("salon-solitaire-v1", g), savedGame({ tab: [[[1, 1]], [[1, 2]], [[1, 3]]] }));
  await page.reload();
  await page.getByRole("button", { name: "as de cœur, colonne 1" }).click();
  await page.getByRole("button", { name: "as de cœur, colonne 1" }).click();
  await expect(page.getByRole("button", { name: "Pile des cœurs : 3 de cœur" })).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("button", { name: /, colonne \d/ })).toHaveCount(0);
  // One step back (Ctrl+Z) takes the three cards back.
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("button", { name: "as de cœur, colonne 1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "3 de cœur, colonne 3" })).toBeVisible();
});

/** Drags the card named so onto the middle of another element: real mouse movements, a few steps. */
async function dragTo(page: import("@playwright/test").Page, name: string, onto: import("@playwright/test").Locator, below = 0) {
  const from = (await page.getByRole("button", { name }).boundingBox())!;
  const to = (await onto.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 12);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 5, from.y + 20, { steps: 2 });
  await page.mouse.move(to.x + to.width / 2, to.y + 20 + below, { steps: 8 });
  await page.mouse.up();
}

test("Le solitaire: cards are dragged, a stack too, and a move that is not allowed goes back", async ({ page }) => {
  await page.goto("/jeux/salon/solitaire");
  // 6♥ and 5♠ on column 1 (a stack), 7♣ on column 2, A♥ in the waste, the rest in the stock.
  await page.evaluate((g) => window.localStorage.setItem("salon-solitaire-v1", g), savedGame({ tab: [[[1, 6], [0, 5]], [[3, 7]], [[2, 9]]], waste: [[1, 1]] }));
  await page.reload();

  // Not allowed: the 5♠ on the 9♦ (a black on a red, but not one lower): it goes back where it was.
  await dragTo(page, "5 de pique, colonne 1", page.getByRole("button", { name: "9 de carreau, colonne 3" }));
  await page.waitForTimeout(350);
  await expect(page.getByRole("button", { name: "5 de pique, colonne 1" })).toBeVisible();

  // A stack: the 6♥ with the 5♠ on it go onto the 7♣, both at once.
  await dragTo(page, "6 de cœur, colonne 1", page.getByRole("button", { name: "7 de trèfle, colonne 2" }), 30);
  await expect(page.getByRole("button", { name: "6 de cœur, colonne 2" })).toBeVisible();
  await expect(page.getByRole("button", { name: "5 de pique, colonne 2" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Colonne 1, vide" })).toBeVisible();

  // The ace from the waste, dropped on a foundation.
  await dragTo(page, "Défausse : as de cœur", page.getByRole("button", { name: "Pile des cœurs, vide" }));
  await expect(page.getByRole("button", { name: "Pile des cœurs : as de cœur" })).toBeVisible();
  await page.screenshot({ path: "test-results/solitaire-glisser.png", fullPage: true });

  // A drag is not a tap: nothing stays selected, and one step back takes the ace back.
  await expect(page.locator("[aria-pressed=true]").filter({ hasNotText: /Piocher/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Un coup en arrière" }).click();
  await expect(page.getByRole("button", { name: "Défausse : as de cœur" })).toBeVisible();
});

const cellOf = (page: import("@playwright/test").Page, i: number) => page.getByRole("button", { name: new RegExp(`^Ligne ${Math.floor(i / 9) + 1}, colonne ${(i % 9) + 1},`) });

/** Le sudoku: three levels of thirty grids, a digit, a wrong one found, pencil notes, a step back, moving between grids. */
test("Le sudoku: write, check, pencil, take back, change grid", async ({ page }) => {
  await page.goto("/jeux/salon/sudoku");
  await page.evaluate(() => window.localStorage.removeItem("salon-sudoku-v1"));
  await page.reload();
  await expect(page.getByRole("heading", { name: "Le sudoku" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Grille de sudoku" }).getByRole("button")).toHaveCount(81);
  await expect(page.getByRole("button", { name: /^Grille 1 sur 30/ })).toBeVisible();
  await expect(page.getByRole("group", { name: "Niveau" }).getByRole("button")).toHaveCount(3);
  await page.screenshot({ path: "test-results/sudoku-grille.png", fullPage: true });

  // The medium level, its first grid.
  await page.getByRole("group", { name: "Niveau" }).getByRole("button", { name: /^Moyen/ }).click();
  const game = newSudoku(1, 1);
  const empties = game.puzzle.flatMap((d, i) => (d ? [] : [i]));
  const a = empties[0]!;
  const b = empties[1]!;

  // A little help, with no cell chosen: it picks one, fills it and says so.
  const helpButton = page.getByRole("button", { name: "Un coup de pouce" });
  await expect(helpButton).toBeEnabled();
  await helpButton.click();
  await expect(page.getByText(/^Un [1-9], ligne [1-9], colonne [1-9]$/)).toBeVisible();
  await page.screenshot({ path: "test-results/sudoku-aide.png", fullPage: true });
  await page.getByRole("button", { name: "Un coup en arrière" }).click();
  await expect(page.getByText(/^Un [1-9], ligne/)).toHaveCount(0);

  // A right digit.
  await cellOf(page, a).click();
  await page.getByRole("button", { name: `Écrire ${game.solution[a]}`, exact: true }).click();
  await expect(cellOf(page, a)).toHaveAccessibleName(new RegExp(`${game.solution[a]}$`));
  // A wrong one is found by « Vérifier », and a step back takes it away.
  const wrong = (game.solution[b]! % 9) + 1;
  await cellOf(page, b).click();
  await page.getByRole("button", { name: `Écrire ${wrong}`, exact: true }).click();
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page.getByText("1 case à revoir")).toBeVisible();
  await page.getByRole("button", { name: "Un coup en arrière" }).click();
  await expect(cellOf(page, b)).toHaveAccessibleName(/vide$/);

  // Pencil: a note, not a digit.
  await page.getByRole("button", { name: "✎ Crayon" }).click();
  await page.getByRole("button", { name: "Noter 4", exact: true }).click();
  await expect(cellOf(page, b)).toHaveAccessibleName(/notes : 4$/);
  await page.screenshot({ path: "test-results/sudoku-jeu.png", fullPage: true });
  await page.getByRole("button", { name: "✎ Crayon" }).click();
  // Ctrl+Z takes the last step back too (the note goes).
  await page.keyboard.press("Control+z");
  await expect(cellOf(page, b)).toHaveAccessibleName(/vide$/);

  // Next grid, then back: what was written is still there; kept on the device too.
  await page.getByRole("button", { name: "Grille suivante" }).click();
  await expect(page.getByRole("button", { name: /^Grille 2 sur 30/ })).toBeVisible();
  await page.getByRole("button", { name: /^Grille 2 sur 30/ }).click();
  await page.getByRole("button", { name: "Grille 12", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Grille 12 sur 30/ })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^Grille 12 sur 30/ }).click();
  await page.getByRole("button", { name: /^Grille 1, commencée/ }).click();
  await expect(cellOf(page, a)).toHaveAccessibleName(new RegExp(`${game.solution[a]}$`));
});

test("Le sudoku: the last cell ends the grid, and the next one is offered", async ({ page }) => {
  await page.goto("/jeux/salon/sudoku");
  const game = newSudoku(0, 1);
  const last = game.puzzle.findIndex((d) => !d);
  const e = game.puzzle.map((d, i) => (d || i === last ? 0 : game.solution[i]!));
  const saved = { l: 0, n: 1, last: [1, 1, 1], saves: { "0-1": { e, o: game.notes } }, done: [], hist: [] };
  await page.evaluate((g) => window.localStorage.setItem("salon-sudoku-v1", g), JSON.stringify(saved));
  await page.reload();
  await cellOf(page, last).click();
  await page.getByRole("button", { name: `Écrire ${game.solution[last]}`, exact: true }).click();
  await expect(page.getByText("Grille terminée 🧩")).toBeVisible();
  // The grid is celebrated: a small window offers the next grid or the grid itself.
  const bravo = page.getByRole("dialog", { name: "Bravo" });
  await expect(bravo).toBeVisible();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "test-results/sudoku-fin.png", fullPage: true });
  await bravo.getByRole("button", { name: "Voir la grille" }).click();
  await expect(bravo).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Niveau" }).getByRole("button", { name: /^Facile 1\/30/ })).toBeVisible();
  await page.getByRole("button", { name: "Grille suivante" }).last().click();
  await expect(page.getByRole("button", { name: /^Grille 2 sur 30/ })).toBeVisible();
  await expect(page.getByText("Grille terminée")).toHaveCount(0);
});

/** The stock still turns, but nothing can come of it: said for sure, and taken back as soon as the game changes. */
test("Le solitaire: says when a deal is blocked, although there are still cards to draw", async ({ page }) => {
  const same = (a: { s: number; r: number }, b: { s: number; r: number }) => a.s === b.s && a.r === b.r;
  const tops = [{ s: 0, r: 13 }, { s: 1, r: 13 }, { s: 2, r: 13 }, { s: 3, r: 13 }, { s: 1, r: 9 }, { s: 2, r: 9 }, { s: 1, r: 7 }];
  const stock = [{ s: 1, r: 2 }, { s: 2, r: 2 }, { s: 1, r: 3 }];
  const under = freshDeck().filter((c) => ![...tops, ...stock].some((x) => same(x, c)));
  const game = { seed: 5, draw: 1, tableau: tops.map((t, p) => [...under.slice(p * 6, p * 6 + 6).map((c) => ({ ...c, up: false })), { ...t, up: true }]), foundations: [[], [], [], []], stock, waste: [] };
  await page.goto("/jeux/salon/solitaire");
  await page.evaluate((g) => window.localStorage.setItem("salon-solitaire-v1", g), JSON.stringify({ game, hist: [] }));
  await page.reload();
  await expect(page.getByText("Cette donne est bloquée")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/solitaire-bloque.png", fullPage: true });
  await page.getByRole("button", { name: "Nouvelle donne" }).click();
  await expect(page.getByText("Cette donne est bloquée")).toHaveCount(0);
});

/** Colours one can't tell apart (one's eyes, or a phone that repaints them): every liquid can carry its own sign. */
test("Les flacons: signs on the colours, and they stay", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("salon-flacons-v1", JSON.stringify({ cur: 5, best: 5 })));
  await page.goto("/jeux/salon/flacons");
  await expect(page.getByText("12 couleurs")).toBeVisible();
  await expect(page.locator("[data-sign]")).toHaveCount(0);
  await page.getByRole("button", { name: "Mettre des symboles" }).click();
  await expect(page.locator("[data-sign]")).toHaveCount(48);
  expect(new Set(await page.locator("[data-sign]").evaluateAll((l) => l.map((s) => s.querySelector("path")!.getAttribute("d")))).size).toBe(12);
  await page.screenshot({ path: "test-results/flacons-symboles.png" });
  await page.reload();
  await expect(page.locator("[data-sign]")).toHaveCount(48);
  await page.getByRole("button", { name: "Retirer les symboles" }).click();
  await expect(page.locator("[data-sign]")).toHaveCount(0);
});

/** Some phones repaint light pages in dark by themselves (Chrome's « assombrir les sites »): in the salon, colours ARE the game. */
test("Les flacons: a phone that darkens websites leaves the colours alone", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const seen = async (forced: boolean) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setAutoDarkModeOverride", { enabled: forced });
    await page.goto("/jeux/salon/flacons");
    const first = page.getByRole("button", { name: "Flacon 1", exact: true });
    await expect(first).toBeVisible();
    await page.waitForTimeout(600);
    return (await first.screenshot()).toString("base64");
  };
  const plain = await seen(false);
  expect(await seen(true)).toBe(plain);
});
