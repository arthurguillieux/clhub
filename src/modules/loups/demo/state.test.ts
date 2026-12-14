import { describe, expect, it } from "vitest";
import { FIND_NAMES, ROOMS, ROOM_NAMES, SPOTS, START, WINGS, applyDemo, keyToAction, spotsIn, type DemoAction, type DemoState } from "./state";

const play = (...list: DemoAction[]) => list.reduce<DemoState>(applyDemo, START);

describe("the demonstration station", () => {
  it("refuses a shut door, then lets the group in", () => {
    const refused = play({ t: "go", room: "serre" });
    expect(refused.at).toBe("dome");
    expect(refused.banner?.text).toBe("ACCÈS REFUSÉ");
    const inside = play({ t: "door", room: "serre" }, { t: "go", room: "serre" });
    expect(inside).toMatchObject({ at: "serre", near: true });
  });

  it("brings the group back when the door shuts behind them", () => {
    expect(play({ t: "door", room: "serre" }, { t: "go", room: "serre" }, { t: "door", room: "serre" })).toMatchObject({ at: "dome", near: false, doors: [] });
  });

  it("searches only where the group is, and shows what it finds until the next gesture", () => {
    expect(play({ t: "search", spot: "serre.3" }).searched).toEqual([]);
    const found = play({ t: "door", room: "serre" }, { t: "go", room: "serre" }, { t: "search", spot: "serre.3" }, { t: "search", spot: "serre.3" });
    expect(found).toMatchObject({ card: "lampe", searched: ["serre.3"] });
    expect(applyDemo(found, { t: "plan" }).card).toBeNull();
  });

  it("an intrusion opens its door, can turn into a penguin, and leaves", () => {
    const s = play({ t: "intrude", from: "garage" });
    expect(s.doors).toContain("garage");
    const p = applyDemo(s, { t: "penguin" });
    expect(p.intruder?.penguin).toBe(true);
    expect(applyDemo(p, { t: "gone" }).intruder).toBeNull();
    expect(applyDemo(START, { t: "penguin" })).toBe(START);
  });

  it("starts over without the screen missing it", () => {
    const s = play({ t: "power", on: true }, { t: "weather", weather: "blizzard" }, { t: "reset" });
    expect(s).toEqual({ ...START, n: 3 });
  });

  it("has three places to search and one find per room", () => {
    for (const room of ROOMS) {
      expect(spotsIn(room)).toHaveLength(3);
      expect(spotsIn(room).filter((x) => x.find)).toHaveLength(1);
    }
  });

  it("goes through everything from the keyboard alone", () => {
    let s = START;
    for (const key of ["l", "1", "1", "f", "f", "f", "p", "b", "a", "i", "i", "i"]) s = applyDemo(s, keyToAction(key, s)!);
    expect(s).toMatchObject({ power: true, at: WINGS[0], weather: "aurore", intruder: null });
    expect(s.searched).toHaveLength(3);
    expect(keyToAction("f", s)).toBeNull();
    expect(keyToAction("x", s)).toBeNull();
  });

  it("never mentions anything from the real scenario: the people watching will play it", () => {
    const words = [...SPOTS.flatMap((x) => [x.label, x.line]), ...Object.values(ROOM_NAMES), ...Object.values(FIND_NAMES)].join(" ");
    expect(words).not.toMatch(/boucle|virus|contamin|infect|patient|sujet|alpha|b[êe]ta|gamma|labo|archives|infirmerie|dortoir|cassette|badge|seringue|pistolet|m[ée]moire|r[ée]veil|simulation|sang/i);
  });
});
