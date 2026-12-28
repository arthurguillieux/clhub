import { describe, expect, it } from "vitest";
import { compose, concertAt, lengthOf, playingAt, programme, REST_MS, weekOf, type Style } from "./concert";

const at = (iso: string) => Date.parse(iso);
describe("the concert of the park", () => {
  it("is on Saturdays from six to midnight, by the clock of the club, in winter as in summer", () => {
    expect(concertAt(at("2027-01-02T16:59:59Z"))).toBeNull();
    expect(concertAt(at("2027-01-02T17:00:00Z"))).toBe(at("2027-01-02T17:00:00Z"));
    expect(concertAt(at("2027-01-02T22:59:59.500Z"))).toBe(at("2027-01-02T17:00:00Z"));
    expect(concertAt(at("2027-01-02T23:00:00Z"))).toBeNull();
    expect(concertAt(at("2027-07-03T16:30:00Z"))).toBe(at("2027-07-03T16:00:00Z"));
    expect(concertAt(at("2027-01-03T18:00:00Z"))).toBeNull();
  });
  it("keeps the same programme from Sunday to Saturday, and changes it for the next", () => {
    for (const [sunday, saturday, then] of [["2027-01-03T00:00:00Z", "2027-01-09T22:59:00Z", "2027-01-10T00:00:00Z"], ["2027-07-04T00:00:00Z", "2027-07-10T21:59:00Z", "2027-07-11T00:00:00Z"]] as const) {
      expect(weekOf(at(sunday))).toBe(weekOf(at(saturday)));
      expect(weekOf(at(then))).toBe(weekOf(at(saturday)) + 1);
    }
    for (let w = 2900; w < 2960; w++) {
      const [now, next] = [programme(w), programme(w + 1)];
      expect(programme(w)).toEqual(now);
      expect(new Set(now.map((t) => t.title)).size).toBe(3);
      expect(next.some((t) => now.some((n) => n.title === t.title))).toBe(false);
    }
  });
  it("is written properly, whatever the number", () => {
    for (const style of ["valse", "swing", "marche", "bossa", "ballade"] as Style[])
      for (let seed = 1; seed < 80; seed++) {
        const t = compose(style, seed);
        expect(lengthOf(t)).toBeGreaterThan(70_000);
        expect(lengthOf(t)).toBeLessThan(160_000);
        const lead = t.notes.filter((n) => n.who === "owl"),
          home = lead.at(-1)!;
        const wrong = t.notes.filter((n) => n.at < 0 || n.at >= t.beats || (n.who === "owl" && (n.n < 60 || n.n > 98)) || (n.who === "fox" && (n.n < 32 || n.n > 46)));
        // One breath plays one note at a time; it ends at home, over its own chord.
        for (const who of ["owl", "fox"] as const) wrong.push(...t.notes.filter((n) => n.who === who).filter((n, i, all) => i && all[i - 1]!.at + all[i - 1]!.last > n.at + 0.2));
        expect(wrong, `${style} ${seed}`).toEqual([]);
        expect((home.n - t.notes.filter((n) => n.who === "fox").at(-1)!.n) % 12).toBe(0);
      }
  });
  it("plays them one after the other, clapped in between, then again", () => {
    const tunes = programme(2900),
      [a, b, c] = tunes.map(lengthOf) as [number, number, number];
    expect(playingAt(tunes, 0)).toEqual({ i: 0, into: 0 });
    expect(playingAt(tunes, a + 1000)).toEqual({ i: 0, into: a + 1000 });
    expect(playingAt(tunes, a + REST_MS + 5).i).toBe(1);
    expect(playingAt(tunes, a + b + c + 3 * REST_MS + 7).i).toBe(0);
  });
});
