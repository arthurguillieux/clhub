import { describe, expect, it } from "vitest";
import { challengeDay, readRun, begin, chargeNeeded, damageOf, effect, improvable, play, seeded, standing, told, type Foe, type Move, type Run } from "./tower";

const roll = (s: number) => () => (s = (s * 48271) % 2147483647) / 2147483647;
/** Always the middle: nothing is missed, nothing is critical. */
const even = () => 0.5;
const foe = (o: Partial<Foe> = {}): Foe => ({ id: "f0", k: "slime", ty: "eau", elite: false, lv: 1, hp: 500, hpMax: 500, atk: 10, xp: 6, burn: 0, burnP: 0, shield: 0, dead: false, turn: 0, charged: false, next: { k: "atk", v: 10 }, ...o });
const facing = (foes: Foe[], o: Partial<Run> = {}): Run => ({ ...begin("bran", "2026-12-27", even).run, foes, ...o });
const hit = (r: Run, m: Move) => play(r, m, even)!;

/** Someone who plays anything that can be played. */
function climb(seed: number, day: string | null) {
  const dice = roll(seed),
    bot = roll(seed + 1);
  let { run } = begin((["bran", "ysolde", "maelle", "nolwenn"] as const)[seed % 4]!, day, dice);
  const seen: Run[] = [run];
  for (let n = 0; n < 3000 && run.phase !== "over"; n++) {
    let m: Move = { t: "choix", i: 0 };
    if (run.phase === "fight") {
      const ready = run.w.map((_, i) => i).filter((i) => !run.w[i]!.cd),
        left = standing(run);
      m = run.charge >= chargeNeeded(run) ? { t: "pouvoir" } : ready.length ? { t: "arme", i: ready[Math.floor(bot() * ready.length)]!, foe: left[Math.floor(bot() * left.length)]!.id } : { t: "parer" };
    } else m = { t: "choix", i: Math.floor(bot() * { up: improvable(run).length, chest: run.offers.length, door: run.doors.length, rest: 2 }[run.phase as "up"]) };
    const next = play(run, m, dice);
    expect(next, JSON.stringify(m)).not.toBeNull();
    run = next!.run;
    seen.push(run);
  }
  return seen;
}

describe("the tower of the east", () => {
  it("has its three elements in a ring, and one that takes no side", () => {
    expect([effect("feu", "nat"), effect("nat", "eau"), effect("eau", "feu")]).toEqual([2, 2, 2]);
    expect([effect("nat", "feu"), effect("feu", "feu")]).toEqual([0.5, 0.5]);
    expect([effect("neu", "neu"), effect("neu", "feu"), effect("feu", "neu")]).toEqual([1, 1, 1]);
  });

  it("is the same for everyone on the day's challenge", () => {
    const [a, b] = [1, 5].map((s) => begin("bran", "2026-12-27", roll(s)).run.foes.map((f) => [f.k, f.lv]));
    expect(a).toEqual(b);
    expect(seeded("D2026-12-27|s1fight")()).toBe(seeded("D2026-12-27|s1fight")());
  });

  it("never gets stuck, whatever one plays, until one falls", () => {
    for (let s = 1; s <= 24; s++) {
      const all = climb(s, s % 2 ? "2026-12-27" : null),
        last = all[all.length - 1];
      expect(last!.phase).toBe("over");
      for (const r of all) {
        expect(r.hp).toBeLessThanOrEqual(r.hpMax);
        expect(r.w.length).toBeLessThanOrEqual(4);
        expect(r.combo).toBeGreaterThanOrEqual(1);
      }
      // It is kept between two visits: what comes back is what was left.
      expect(JSON.parse(JSON.stringify(last))).toEqual(last);
    }
  });

  it("breaks a guard and stops a charge with a neutral weapon", () => {
    const { run, beats } = hit(facing([foe({ shield: 40, next: { k: "charge", ch: true } })]), { t: "arme", i: 0 });
    expect(beats[0]!.marks.map((m) => m.text)).toEqual(expect.arrayContaining(["Garde brisée", "Interrompu"]));
    expect(run.combo).toBe(1.5);
    expect(run.hp).toBe(run.hpMax);
  });

  it("halves a blow one guards against, and rewards reading it", () => {
    const foes = [foe({ k: "golem", next: { k: "big", v: 40 } })];
    const taken = (m: Move) => {
      const { run } = hit(facing(foes), m);
      return [run.hpMax - run.hp, run.combo];
    };
    expect(taken({ t: "arme", i: 0 })).toEqual([40, 1]);
    expect(taken({ t: "parer" })).toEqual([20, 1.3]);
  });

  it("asks who to strike when there are several, and refuses what cannot be", () => {
    const two = facing([foe(), foe({ id: "f1" })]);
    expect(play(two, { t: "arme", i: 0 }, even)).toBeNull();
    expect(play(two, { t: "arme", i: 3, foe: "f0" }, even)).toBeNull();
    expect(play(two, { t: "pouvoir" }, even)).toBeNull();
    expect(play(two, { t: "choix", i: 0 }, even)).toBeNull();
    expect(hit(two, { t: "arme", i: 0, foe: "f1" }).run.foes[0]!.hp).toBe(500);
    expect(two.foes[1]!.hp).toBe(500);
  });

  it("changes a weapon at its best with the right charm", () => {
    const r = facing([foe({ hp: 1 })], { w: [{ id: "epee", lv: 5, cd: 0 }], pas: [{ id: "armure", lv: 5 }] });
    const chest = hit(r, { t: "arme", i: 0 }).run;
    expect(chest.phase).toBe("chest");
    expect(chest.offers[0]).toEqual({ k: "evo", w: "epee", p: "armure", to: "gardien" });
    const after = hit(chest, { t: "choix", i: 0 }).run;
    expect(after.w).toMatchObject([{ id: "gardien", lv: 5 }]);
    expect(damageOf(after, "gardien", 5)).toBeGreaterThan(damageOf(chest, "epee", 5));
    expect(after.phase).toBe("door");
  });

  it("says what each foe prepares, with what it will cost; not under the pact of the night", () => {
    const f = foe({ next: { k: "dbl", v: 10 } });
    expect(told(facing([f]), f)).toBe("Attaque 10 × 2");
    expect(told(facing([f], { pas: [{ id: "armure", lv: 5 }] }), f)).toBe("Attaque 7 × 2");
    expect(told(facing([f], { pacts: { nuit: 1 } }), f)).toBeNull();
  });

  it("keeps a guardian for every tenth floor", () => {
    const doors = facing([foe({ hp: 1 })], { floor: 9 });
    let r = hit(doors, { t: "arme", i: 0 }).run;
    while (r.phase !== "door") r = hit(r, { t: "choix", i: 0 }).run;
    expect(r.doors).toEqual(["boss"]);
    expect(hit(r, { t: "choix", i: 0 }).run.foes[0]).toMatchObject({ k: "boss", ty: "feu" });
  });
});

describe("what is kept of a climb", () => {
  it("comes back as it was", () => {
    let { run } = begin("nolwenn", "2026-12-27");
    for (let i = 0; i < 40; i++) run = play(run, run.phase === "fight" ? { t: "arme", i: 0 } : { t: "choix", i: 0 })?.run ?? play(run, { t: "parer" })?.run ?? run;
    expect(readRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
  });
  it("is left aside when it makes no sense", () => {
    const { run } = begin("bran", null);
    for (const bad of [null, 3, "x", {}, { ...run, v: 2 }, { ...run, hero: "toString" }, { ...run, hp: -4 }, { ...run, score: Infinity }, { ...run, w: [] }, { ...run, w: [{ id: "constructor", lv: 1, cd: 0 }] }, { ...run, doors: ["cave"] }, { ...run, day: "hier" }]) expect(readRun(bad)).toBeNull();
  });
  it("counts its days by the clock of the club", () => {
    expect([challengeDay(new Date("2026-12-27T22:59:00Z")), challengeDay(new Date("2026-12-27T23:01:00Z"))]).toEqual(["2026-12-27", "2026-12-28"]);
  });
});
