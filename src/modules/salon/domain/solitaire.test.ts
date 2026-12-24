import { describe, expect, it } from "vitest";
import { autoUp, canFinish, deal, destinations, drawStock, finishStep, fitsFoundation, fitsTableau, isWon, move, readGame, type Game, type TCard } from "./solitaire";

const up = (s: 0 | 1 | 2 | 3, r: number): TCard => ({ s, r, up: true });
const empty = (): Game => ({ seed: 1, draw: 1, tableau: [[], [], [], [], [], [], []], foundations: [[], [], [], []], stock: [], waste: [] });

describe("la donne", () => {
  it("has 52 different cards, 28 on the tableau (one face up per pile), 24 in the stock", () => {
    const g = deal(7);
    const all = [...g.tableau.flat(), ...g.stock];
    expect(new Set(all.map((c) => c.s * 13 + c.r)).size).toBe(52);
    expect(g.tableau.map((p) => p.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(g.tableau.every((p) => p.filter((c) => c.up).length === 1 && p[p.length - 1]!.up)).toBe(true);
    expect(g.stock).toHaveLength(24);
  });
  it("is the same for the same seed, and different for another", () => {
    expect(deal(5)).toEqual(deal(5));
    expect(deal(5)).not.toEqual(deal(6));
  });
});

describe("the rules", () => {
  it("a card goes on one rank higher of the other colour; a king alone on an empty pile", () => {
    expect(fitsTableau({ s: 0, r: 6 }, [up(1, 7)])).toBe(true);
    expect(fitsTableau({ s: 0, r: 6 }, [up(3, 7)])).toBe(false);
    expect(fitsTableau({ s: 0, r: 6 }, [up(1, 8)])).toBe(false);
    expect(fitsTableau({ s: 0, r: 13 }, [])).toBe(true);
    expect(fitsTableau({ s: 0, r: 12 }, [])).toBe(false);
    expect(fitsTableau({ s: 0, r: 6 }, [{ s: 1, r: 7, up: false }])).toBe(false);
  });
  it("the foundation takes the ace, then each rank of the same suit", () => {
    expect(fitsFoundation({ s: 1, r: 1 }, [])).toBe(true);
    expect(fitsFoundation({ s: 1, r: 2 }, [])).toBe(false);
    expect(fitsFoundation({ s: 1, r: 2 }, [{ s: 1, r: 1 }])).toBe(true);
    expect(fitsFoundation({ s: 2, r: 2 }, [{ s: 1, r: 1 }])).toBe(false);
  });
  it("moves a run of cards and turns the card left face down", () => {
    const g = empty();
    g.tableau[0] = [{ s: 0, r: 9, up: false }, up(1, 7), up(0, 6)];
    g.tableau[1] = [up(3, 8)];
    const next = move(g, { k: "tab", p: 0, i: 1 }, { k: "tab", p: 1 })!;
    expect(next.tableau[1]!.map((c) => c.r)).toEqual([8, 7, 6]);
    expect(next.tableau[0]![0]).toMatchObject({ r: 9, up: true });
    expect(g.tableau[0]).toHaveLength(3); // the old state is untouched: undoing is keeping it
  });
  it("refuses a face-down card, a wrong pile, and two cards on a foundation", () => {
    const g = empty();
    g.tableau[0] = [{ s: 0, r: 9, up: false }, up(1, 7)];
    g.tableau[1] = [up(3, 3)];
    expect(move(g, { k: "tab", p: 0, i: 0 }, { k: "tab", p: 1 })).toBeNull();
    expect(move(g, { k: "tab", p: 0, i: 1 }, { k: "tab", p: 1 })).toBeNull();
    g.tableau[2] = [up(0, 1), up(0, 1)];
    expect(move(g, { k: "tab", p: 2, i: 0 }, { k: "found", f: 0 })).toBeNull();
  });
  it("plays the waste and the foundations, and double-tap goes up", () => {
    const g = empty();
    g.waste = [{ s: 2, r: 1 }];
    const a = autoUp(g, { k: "waste" })!;
    expect(a.foundations[2]).toHaveLength(1);
    expect(a.waste).toHaveLength(0);
    a.tableau[0] = [up(0, 2)];
    const back = move({ ...a, tableau: [[up(0, 3)], ...a.tableau.slice(1)] }, { k: "found", f: 2 }, { k: "tab", p: 0 });
    expect(back).toBeNull(); // a red ace does not go on a black 3
    expect(destinations(g, { k: "waste" })).toContainEqual({ k: "found", f: 2 });
  });
});

describe("the stock", () => {
  it("draws one or three cards, and turns back when empty", () => {
    const one = deal(3, 1);
    const d1 = drawStock(one)!;
    expect(d1.waste).toHaveLength(1);
    expect(d1.stock).toHaveLength(23);
    const three = drawStock(deal(3, 3))!;
    expect(three.waste).toHaveLength(3);
    let g = deal(3, 3);
    for (let i = 0; i < 8; i++) g = drawStock(g)!;
    expect(g.stock).toHaveLength(0);
    expect(g.waste).toHaveLength(24);
    const again = drawStock(g)!;
    expect(again.waste).toHaveLength(0);
    expect(again.stock).toHaveLength(24);
    expect(drawStock(empty())).toBeNull();
  });
  it("draw 3: the order of the waste is kept, the last drawn is on top", () => {
    const g = deal(9, 3);
    const top3 = g.stock.slice(-3);
    const d = drawStock(g)!;
    expect(d.waste.map((c) => c.r + c.s * 13)).toEqual([...top3].reverse().map((c) => c.r + c.s * 13));
  });
});

describe("the end", () => {
  it("can finish when all is face up and the stock is empty, and goes up to a win", () => {
    let g = empty();
    // everything on the tableau in order: each suit a single pile from king down to ace
    g.tableau = [0, 1, 2, 3].map((s) => Array.from({ length: 13 }, (_, k) => up(s as 0, 13 - k)));
    g.tableau.push([], [], []);
    expect(canFinish(g)).toBe(true);
    let n = 0;
    while (!isWon(g)) {
      const next = finishStep(g);
      expect(next).not.toBeNull();
      g = next!;
      n++;
    }
    expect(n).toBe(52);
    expect(canFinish(g)).toBe(false);
  });
});

describe("reading back a kept game", () => {
  it("keeps a good one and starts over from anything odd", () => {
    const g = deal(11, 3);
    expect(readGame(JSON.parse(JSON.stringify(g)), 1)).toEqual(g);
    expect(readGame(null, 5)).toEqual(deal(5));
    const broken = JSON.parse(JSON.stringify(g));
    broken.stock.pop();
    expect(readGame(broken, 5)).toEqual(deal(5));
  });
});
