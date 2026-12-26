import { describe, expect, it } from "vitest";
import { deal, destinations, drawStock, isWon, move, type Game, type Src, type TCard } from "./solitaire";
import { outlook } from "./solitaireStuck";

const up = (s: 0 | 1 | 2 | 3, r: number): TCard => ({ s, r, up: true });
const down = (s: 0 | 1 | 2 | 3, r: number): TCard => ({ s, r, up: false });
const table = (over: Partial<Game> = {}): Game => ({ seed: 1, draw: 1, tableau: [[], [], [], [], [], [], []], foundations: [[], [], [], []], stock: [], waste: [], ...over });

const sources = (g: Game): Src[] => [
  { k: "waste" },
  ...g.tableau.flatMap((pile, p) => pile.flatMap((c, i) => (c.up ? [{ k: "tab" as const, p, i }] : []))),
  ...g.foundations.map((_, f) => ({ k: "found" as const, f })),
];
const nexts = (g: Game): Game[] => {
  const drawn = drawStock(g);
  return [...(drawn ? [drawn] : []), ...sources(g).flatMap((s) => destinations(g, s).map((d) => move(g, s, d)!))];
};
const hidden = (g: Game) => g.tableau.flat().filter((c) => !c.up).length;
const raised = (g: Game) => g.foundations.reduce((n, f) => n + f.length, 0);

/** The same question asked the plain way, move by move with the game's own rules. Null when there is too much to look at. */
function plainly(g: Game, max: number): "alive" | "stuck" | null {
  const key = (x: Game) => JSON.stringify([x.tableau, x.foundations.map((f) => f.length), x.stock, x.waste.length]);
  const seen = new Set([key(g)]);
  const queue = [g];
  for (let i = 0; i < queue.length; i++) {
    if (seen.size > max) return null;
    for (const n of nexts(queue[i]!)) {
      if (hidden(n) < hidden(g) || raised(n) > raised(g)) return "alive";
      const k = key(n);
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(n);
      }
    }
  }
  return "stuck";
}

describe("is there still a way forward?", () => {
  it("sees that turning the stock over and over leads nowhere", () => {
    // Only red cards showing, and two red threes in the stock: it turns, nothing moves.
    const g = table({ tableau: [[down(0, 1), up(1, 9)], [down(3, 1), up(2, 9)], [up(1, 5)], [up(2, 5)], [up(1, 12)], [up(2, 12)], [up(1, 7)]], stock: [{ s: 1, r: 3 }, { s: 2, r: 3 }] });
    expect(drawStock(g)).not.toBeNull();
    expect(outlook(g)).toBe("stuck");
  });
  it("finds the card deep in the stock, and a way that takes several moves", () => {
    const tableau = [[down(0, 1), up(1, 9)], [up(2, 11)], [up(2, 12)], [up(1, 12)], [up(1, 5)], [up(2, 5)], [up(1, 7)]];
    expect(outlook(table({ tableau, stock: [{ s: 0, r: 10 }, { s: 1, r: 3 }, { s: 2, r: 3 }] }))).toBe("alive"); // the ten on the jack, then the nine on the ten
  });
  it("three at a time, a card can stay out of reach that one at a time gives", () => {
    const g = table({ tableau: [[up(1, 13)], [up(2, 13)], [up(0, 13)], [up(3, 13)], [up(1, 9)], [up(2, 9)], [up(1, 11)]], stock: [{ s: 2, r: 3 }, { s: 0, r: 1 }, { s: 1, r: 3 }] });
    expect(outlook(g)).toBe("alive");
    expect(outlook({ ...g, draw: 3 })).toBe("stuck");
  });
  it("says nothing rather than guess", () => {
    const g = table({ tableau: [[down(0, 1), up(1, 9)], [up(2, 11)], [up(2, 12)], [], [], [], []], stock: [{ s: 1, r: 3 }, { s: 2, r: 13 }, { s: 1, r: 13 }] });
    expect(outlook(g)).toBe("stuck");
    expect(outlook(g, 2)).toBe("unknown");
  });

  it("agrees with the plain search on real games, played to the end", () => {
    let seed = 1;
    const rand = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const met = { alive: 0, stuck: 0 };
    for (let k = 0; k < 60; k++) {
      let g = deal(1000 + k, k % 2 ? 3 : 1);
      for (let step = 0; step < 400 && !isWon(g); step++) {
        const all = nexts(g);
        const good = all.filter((n) => hidden(n) < hidden(g) || raised(n) > raised(g));
        const from = good.length ? good : all;
        if (!from.length) break;
        g = from[rand(from.length)]!;
      }
      const plain = plainly(g, 1500);
      if (!plain) continue;
      expect(outlook(g), `deal ${1000 + k}`).toBe(plain);
      met[plain]++;
    }
    expect(met.stuck).toBeGreaterThan(5);
    expect(met.alive).toBeGreaterThan(0);
  }, 60_000);
});
