import { describe, expect, it } from "vitest";
import { addPiece, copyPiece } from "./edit";
import { changeGnomes, choicesOfPart, cleanCode, cleanGnomeName, FIRST_GNOME, holdsGnome, nameFor, PARTS, randomGnome, readGnome, writeGnome } from "./gnomes";
import { defaultHouse } from "./house";
import { gateOf, lotOf } from "./lots";
import { readSoundHouse } from "./read";

const gate = gateOf(lotOf(null));
const code = (over: Partial<typeof FIRST_GNOME> = {}) => writeGnome({ ...FIRST_GNOME, ...over });

describe("garden gnomes", () => {
  it("come back as they were written, whatever is chosen", () => {
    for (const p of PARTS) for (let v = 0; v < choicesOfPart(p); v++) expect(readGnome(code({ [p.k]: v }))[p.k], p.k).toBe(v);
    let n = 0;
    for (let i = 0; i < 50; i++) {
      const look = randomGnome((of) => (n = (n * 7 + 3) % 97) % of);
      expect(readGnome(writeGnome(look))).toEqual(look);
    }
  });
  it("can always be drawn, whatever one is given", () => {
    for (const odd of [undefined, "", "zzzzzzzzzzzzzzzzzzzz", "<b>", 12, "0"]) expect(cleanCode(odd)).toMatch(new RegExp(`^[0-9a-z]{${PARTS.length}}$`));
    expect(cleanGnomeName("  Tire   bouchon \n")).toBe("Tire bouchon");
    expect(cleanGnomeName(null)).toBe("");
  });
  it("never proposes a name I have already given", () => {
    const mine: { name: string }[] = [];
    for (let i = 0; i < 40; i++) mine.push({ name: nameFor(mine, () => 0) });
    expect(new Set(mine.map((g) => g.name)).size).toBe(40);
  });
  it("stand in a garden and in a room, several times, and may be saved", () => {
    const h = defaultHouse("nain");
    const out = addPiece(h, "out", "nain", [gate[0], gate[1] - 2], gate, -1, 1, { n: code() })!;
    const two = copyPiece(out.house, "out", out.at!, gate, 1)!;
    const all = addPiece(two.house, "in", "nain", [6, 6], gate, -1, 1, { n: code({ hat: 4 }) })!.house;
    expect(all.yard.filter((o) => o.k === "nain").map((o) => o.n)).toEqual([code(), code()]);
    const kept = readSoundHouse(JSON.parse(JSON.stringify(all)), gate)!;
    expect(holdsGnome(kept, code({ hat: 4 }))).toBe(true);
    // Painted again, then gone: only that one.
    const blue = changeGnomes(kept, code(), code({ hatTone: 2 }));
    expect(blue.yard.filter((o) => o.n === code({ hatTone: 2 }))).toHaveLength(2);
    const gone = changeGnomes(blue, code({ hatTone: 2 }), null);
    expect(gone.yard.some((o) => o.k === "nain")).toBe(false);
    expect(holdsGnome(gone, code({ hat: 4 }))).toBe(true);
    expect(gone.yard).toHaveLength(h.yard.length);
  });
});
