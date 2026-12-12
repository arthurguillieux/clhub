import { describe, expect, it } from "vitest";
import { ENGINES, isDuelGame, soleActor } from "./engine";

describe("le moteur des duels", () => {
  const e = ENGINES.morpion;

  it("reconnaît les jeux de duel", () => {
    expect(isDuelGame("morpion")).toBe(true);
    expect(isDuelGame("bataille")).toBe(true);
    expect(isDuelGame("echecs")).toBe(false);
    expect(isDuelGame(undefined)).toBe(false);
  });

  it("l'hôte joue les X et commence ; chacun à son tour", () => {
    let s = e.initial();
    expect(soleActor(e, s)).toBe("host");
    expect(e.apply(s, 4, "guest")).toBeNull(); // pas son tour
    s = e.apply(s, 4, "host")!.state;
    expect(soleActor(e, s)).toBe("guest");
    expect(e.apply(s, 4, "guest")).toBeNull(); // case prise
    expect(e.apply(s, "x", "guest")).toBeNull(); // pas une case
    s = e.apply(s, 0, "guest")!.state;
    expect(soleActor(e, s)).toBe("host");
  });

  it("donne le gagnant au côté qui a aligné, puis plus personne ne joue", () => {
    let s = e.initial();
    for (const [m, side] of [[0, "host"], [3, "guest"], [1, "host"], [4, "guest"]] as const) s = e.apply(s, m, side)!.state;
    const last = e.apply(s, 2, "host")!;
    expect(last).toMatchObject({ over: true, winner: "host" });
    expect(soleActor(e, last.state)).toBeNull();
    expect(e.apply(last.state, 8, "guest")).toBeNull();
  });

  it("la bataille navale : les deux placent en même temps, la vue cache la flotte adverse", () => {
    const b = ENGINES.bataille;
    let s = b.initial();
    expect(b.canAct(s, "host") && b.canAct(s, "guest")).toBe(true);
    expect(soleActor(b, s)).toBeNull(); // les deux à la fois
    const fleet = [0, 20, 40, 60, 80].map((start, i) => ({ cells: Array.from({ length: [5, 4, 3, 3, 2][i]! }, (_, k) => start + k) }));
    s = b.apply(s, { t: "ready", ships: fleet }, "guest")!.state;
    expect(soleActor(b, s)).toBe("host");
    s = b.apply(s, { t: "ready", ships: fleet }, "host")!.state;
    expect(soleActor(b, s)).toBe("host"); // l'hôte tire en premier
    expect(JSON.stringify(b.view(s, "host"))).not.toContain('"guest"');
    const r = b.apply(s, { t: "fire", cell: 0 }, "host")!;
    expect(r.over).toBe(false);
    expect(soleActor(b, r.state)).toBe("guest");
  });

  it("Puissance 4 : l'hôte joue les rouges et commence, le gagnant est celui qui aligne", () => {
    const c = ENGINES.puissance4;
    expect(isDuelGame("puissance4")).toBe(true);
    let s = c.initial();
    expect(soleActor(c, s)).toBe("host");
    expect(c.apply(s, 3, "guest")).toBeNull(); // pas son tour
    expect(c.apply(s, 9, "host")).toBeNull(); // pas une colonne
    for (const [m, side] of [[0, "host"], [6, "guest"], [1, "host"], [6, "guest"], [2, "host"], [6, "guest"]] as const) s = c.apply(s, m, side)!.state;
    const win = c.apply(s, 3, "host")!;
    expect(win).toMatchObject({ over: true, winner: "host" });
    expect(c.apply(win.state, 4, "guest")).toBeNull();
    expect(soleActor(c, win.state)).toBeNull();
    const conceded = c.concede(s, "guest") as { over: boolean };
    expect(conceded.over).toBe(true);
  });

  it("un nul n'a pas de gagnant", () => {
    let s = e.initial();
    const moves = [0, 1, 2, 4, 3, 5, 7, 6, 8];
    let r = null as ReturnType<typeof e.apply>;
    moves.forEach((m, i) => {
      r = e.apply(s, m, i % 2 === 0 ? "host" : "guest");
      s = r!.state;
    });
    expect(r).toMatchObject({ over: true, winner: null });
  });
});
