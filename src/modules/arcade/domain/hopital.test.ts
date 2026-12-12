import { describe, expect, it } from "vitest";
import { STRIKES, arrived, crowdAt, go, intervalAt, newWard, patienceAt, step, type Call, type Ward } from "./hopital";

const rand = () => 0.99;
const call = (over: Partial<Call> = {}): Call => ({ room: 0, need: "tension", left: 20, patience: 20, urgent: false, done: 0, ...over });
const quiet = (over: Partial<Ward> = {}): Ward => ({ ...newWard(), nextIn: 999, ...over });
const run = (w: Ward, seconds: number, holding: number | null = null) => {
  for (let i = 0; i < seconds / 0.05; i++) w = step(w, 0.05, holding, rand).ward;
  return w;
};

describe("Une journée à l'hôpital", () => {
  it("walks to the room, and cares only while the finger stays", () => {
    let w = go(quiet({ calls: [call()] }), { type: "room", room: 0 });
    w = run(w, 3);
    expect(arrived(w, 0)).toBe(true);
    expect(w.calls).toHaveLength(1);
    w = run(w, 1.3, 0);
    expect(w.calls).toHaveLength(0);
    expect(w.cares).toBe(1);
    expect(w.score).toBeGreaterThan(100);
  });

  it("goes all the way to the cupboard once asked, then does what was asked meanwhile", () => {
    let w = go(quiet(), { type: "stock", stock: "medicament" });
    w = run(w, 0.3);
    expect(w.bag).toEqual([]);
    w = go(w, { type: "room", room: 3 });
    expect(w.target).toEqual({ type: "stock", stock: "medicament" });
    w = run(w, 4);
    expect(w.bag).toEqual(["medicament"]);
    expect(w.target).toEqual({ type: "room", room: 3 });
    expect(w.next).toBeNull();
    expect(arrived(w, 3)).toBe(true);
  });

  it("keeps only the last thing asked while fetching", () => {
    let w = go(quiet(), { type: "stock", stock: "medicament" });
    w = go(go(w, { type: "room", room: 1 }), { type: "room", room: 2 });
    w = run(w, 5);
    expect(arrived(w, 2)).toBe(true);
  });

  it("needs the right item, fetched at the station, and carries two", () => {
    let w = go(quiet({ calls: [call({ need: "eau" })] }), { type: "room", room: 0 });
    w = run(w, 5, 0);
    expect(w.cares).toBe(0);
    for (const stock of ["perfusion", "medicament", "eau"] as const) w = run(go(w, { type: "stock", stock }), 3);
    expect(w.bag).toEqual(["medicament", "eau"]);
    w = run(go(w, { type: "room", room: 0 }), 4, 0);
    expect(w.cares).toBe(1);
    expect(w.bag).toEqual(["medicament"]);
  });

  it("pays more for a quicker care, double for an urgent one", () => {
    const care = (c: Partial<Call>) => run(run(go(quiet({ calls: [call(c)] }), { type: "room", room: 0 }), 3), 1.3, 0).score;
    expect(care({})).toBeGreaterThan(care({ left: 6 }));
    expect(care({ urgent: true })).toBeGreaterThan(care({}) * 1.8);
  });

  it("ends at the third unhappy patient", () => {
    const w = run(quiet({ calls: [0, 1, 2].map((room) => call({ room, left: 0.1 })) }), 0.5);
    expect(w.strikes).toBe(STRIKES);
    expect(w.over).toBe(true);
  });

  it("keeps getting harder", () => {
    for (let t = 0; t < 300; t += 20) {
      expect(intervalAt(t + 20)).toBeLessThan(intervalAt(t));
      expect(patienceAt(t + 20)).toBeLessThan(patienceAt(t));
      expect(crowdAt(t + 20)).toBeGreaterThanOrEqual(crowdAt(t));
    }
  });
});
