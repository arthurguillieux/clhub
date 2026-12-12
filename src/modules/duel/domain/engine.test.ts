import { describe, expect, it } from "vitest";
import { ENGINES, isDuelGame } from "./engine";

describe("le moteur des duels", () => {
  const e = ENGINES.morpion;

  it("reconnaît les jeux de duel", () => {
    expect(isDuelGame("morpion")).toBe(true);
    expect(isDuelGame("echecs")).toBe(false);
    expect(isDuelGame(undefined)).toBe(false);
  });

  it("l'hôte joue les X et commence ; chacun à son tour", () => {
    let s = e.initial();
    expect(e.turn(s)).toBe("host");
    expect(e.apply(s, 4, "guest")).toBeNull(); // pas son tour
    s = e.apply(s, 4, "host")!.state;
    expect(e.turn(s)).toBe("guest");
    expect(e.apply(s, 4, "guest")).toBeNull(); // case prise
    expect(e.apply(s, "x", "guest")).toBeNull(); // pas une case
    s = e.apply(s, 0, "guest")!.state;
    expect(e.turn(s)).toBe("host");
  });

  it("donne le gagnant au côté qui a aligné, puis plus personne ne joue", () => {
    let s = e.initial();
    for (const [m, side] of [[0, "host"], [3, "guest"], [1, "host"], [4, "guest"]] as const) s = e.apply(s, m, side)!.state;
    const last = e.apply(s, 2, "host")!;
    expect(last).toMatchObject({ over: true, winner: "host" });
    expect(e.turn(last.state)).toBeNull();
    expect(e.apply(last.state, 8, "guest")).toBeNull();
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
