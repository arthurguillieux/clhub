import { describe, expect, it } from "vitest";
import { BEDS, daysLeft, GARDEN, gardenBlocks, growthOf, HUT, hutBlocks, KINDS, nameOfSoup, PICNIC, POT, ripeness, SOUP, soupOf, stageOf, type Pick } from "./garden";
import { meadowBlocks, SIGN, GATE, inMeadow, MEADOW, OUTINGS, outing, PERCHES, readGoat, cleanName, OURS } from "./goats";
import { inWild, TREES, WALKS, WILD, wildBlocks } from "./wild";

const pick = (day: string, by: string[] = ["Nora"], kind: Pick["kind"] = "carotte"): Pick => ({ kind, day, by });

describe("the garden", () => {
  it("grows by itself, quicker with water, and never goes back", () => {
    expect(growthOf("2027-01-01", 0, "2027-01-01")).toBe(0);
    expect(growthOf("2027-01-01", 0, "2027-01-09")).toBe(8);
    expect(ripeness("carotte", growthOf("2027-01-01", 5, "2027-01-04"))).toBe(1);
    expect(ripeness("radis", growthOf("2027-01-01", 0, "2028-01-01"))).toBe(1);
    // A clock that goes backwards, summer time: nothing negative.
    expect(growthOf("2027-03-29", 0, "2027-03-28")).toBe(0);
    expect(growthOf("2027-03-27", 0, "2027-03-29")).toBe(2);
    expect([0, 0.3, 0.6, 1].map(stageOf)).toEqual([0, 1, 2, 3]);
    expect(daysLeft("radis", 1)).toBe(KINDS.radis.need - 1);
  });
  it("makes a soup of every six baskets, hot that day and the next", () => {
    const six = Array.from({ length: SOUP }, (_, i) => pick("2027-01-10", [i ? "Zoé" : "Élise"], i % 2 ? "poireau" : "carotte"));
    expect(soupOf(0, [], "2027-01-10")).toEqual({ inside: [], ready: null });
    expect(soupOf(4, six.slice(0, 4), "2027-01-10")).toMatchObject({ inside: ["carotte", "poireau", "carotte", "poireau"], ready: null });
    expect(soupOf(6, six, "2027-01-11")).toEqual({ inside: [], ready: { kinds: ["carotte", "poireau"], by: ["Élise", "Zoé"] } });
    expect(soupOf(6, six, "2027-01-12").ready).toBeNull();
    // The next one begins while this one is still hot.
    expect(soupOf(13, [...six.slice(1), ...six, pick("2027-01-11", ["Ana"], "chou")], "2027-01-11")).toMatchObject({ inside: ["chou"], ready: { by: ["Élise", "Zoé"] } });
  });
  it("names the soup", () => {
    expect(nameOfSoup(["carotte", "radis", "poireau"])).toBe("Soupe de carottes, de radis et de poireaux");
    expect(nameOfSoup(["chou"])).toBe("Soupe de choux");
  });
});

describe("the goats", () => {
  it("lets each of them out in turn, never twice in a row at the same place", () => {
    const days = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
    for (const n of [1, 3, 6, 7, 12]) {
      const goats = Array.from({ length: n }, (_, i) => ({ id: "g" + i }));
      const out = days.map((d) => outing(goats, d)!);
      expect(new Set(out.map((o) => o.id)).size).toBe(n);
      out.slice(1).forEach((o, i) => expect(o.at).not.toBe(out[i]!.at));
      expect(new Set(out.map((o) => o.at)).size).toBe(OUTINGS.length);
    }
    expect(outing([], days[0]!)).toBeNull();
    // Whoever has just arrived stays where it is looked for, and changes nothing for the others.
    for (const d of days) expect(outing([...OURS, { id: "new", fresh: true }], d)).toEqual(outing(OURS, d));
  });
  it("reads whatever was kept, and a name without its spaces", () => {
    expect(readGoat({ coat: "noire", horns: "constructor" })).toEqual({ coat: "noire", horns: "petites", collar: "cloche" });
    expect(readGoat(null).coat).toBe("blanche");
    expect(cleanName("  La   grande  ")).toBe("La grande");
    expect(cleanName(3)).toBe("");
    expect(OURS.map((g) => g.look)).toEqual(OURS.map((g) => readGoat(g.look)));
  });
});

describe("the ground they take", () => {
  const shut = new Set([...gardenBlocks(), ...hutBlocks(), ...meadowBlocks(), ...wildBlocks(false)]);
  const seen = new Set(["12,-7"]);
  const todo: [number, number][] = [[12, -7]];
  for (const [x, y] of todo)
    for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const key = `${x + i},${y + j}`;
      if (seen.has(key) || shut.has(key) || !inWild(x + i, y + j)) continue;
      seen.add(key);
      todo.push([x + i, y + j]);
    }
  it("leaves every path free, and lets one reach each bed and the meadow", () => {
    for (const [x, y] of WALKS.flat()) expect(shut.has(`${Math.floor(x)},${Math.floor(y)}`), `${x},${y}`).toBe(false);
    for (const [x, y] of BEDS) expect(seen.has(`${x},${y + 1}`)).toBe(true);
    for (const [x, y] of GATE) expect(seen.has(`${x},${y}`)).toBe(true);
    expect(seen.has(`${SIGN[0]},${SIGN[1] + 1}`)).toBe(true);
    expect(seen.has(`${MEADOW.x1 - 2},${MEADOW.y1 - 4}`)).toBe(true);
    for (const p of PERCHES) expect(inMeadow(p.x, p.y)).toBe(true);
    expect(MEADOW.x1).toBeLessThan(WILD.x1);
    expect(seen.has(POT.at + "")).toBe(true);
    // Each place of the hut: one gets there, and nobody shares it.
    for (const s of PICNIC) expect(seen.has(s.to + ""), s.to + "").toBe(true);
    expect(new Set(PICNIC.map((s) => `${s.x},${s.y}`)).size).toBe(10);
  });
  it("has no tree in it, nor in front of it", () => {
    for (const r of [GARDEN, HUT, MEADOW])
      for (const t of TREES) for (const k of [0, 1, 2, 3]) expect(t.x - k > r.x0 - 0.5 && t.x - k < r.x1 + 0.5 && t.y - k > r.y0 - 0.5 && t.y - k < r.y1 + 0.5, `${t.x},${t.y}`).toBe(false);
  });
});
