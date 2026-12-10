import { describe, expect, it } from "vitest";
import { FILM, RINGS, RISE, ROWS, SPOTS, albumOf, crowdAt, dwellAt, intervalAt, newWedding, reload, shoot, step, upOf, type Actor, type Kind, type Shot, type Wedding } from "./shoot";

const actor = (kind: Kind, over: Partial<Actor> = {}): Actor => ({ id: 1, spot: 4, kind, age: RISE + 0.3, dwell: 3, shot: false, ...over });
const spot = SPOTS[4]!;
const head = { x: spot.x, y: ROWS[spot.row].top - 40 };
const with_ = (...actors: Actor[]): Wedding => ({ ...newWedding(), actors, nextIn: 99 });
const rand = () => 0.5;

describe("Shoot'Em Up", () => {
  it("pays more the sooner the picture is taken", () => {
    const at = (age: number) => shoot(with_(actor("tante", { age: RISE + age })), head.x, head.y).wedding.score;
    expect(at(0)).toBe(ROWS.mid.points * 3);
    expect(at(0.3)).toBeGreaterThan(at(1.5));
    expect(at(1.5)).toBeGreaterThan(at(2.9));
    expect(at(2.99)).toBeGreaterThanOrEqual(ROWS.mid.points / 2);
  });

  it("calls a quick picture perfect and uses a frame", () => {
    const { wedding } = shoot(with_(actor("tante")), head.x, head.y);
    expect(wedding.perfects).toBe(1);
    expect(wedding.film).toBe(FILM - 1);
    expect(wedding.actors[0]!.shot).toBe(true);
  });

  it("keeps getting faster", () => {
    for (let t = 0; t < 240; t += 20) {
      expect(dwellAt(t + 20)).toBeLessThan(dwellAt(t));
      expect(intervalAt(t + 20)).toBeLessThan(intervalAt(t));
      expect(crowdAt(t + 20)).toBeGreaterThanOrEqual(crowdAt(t));
    }
  });

  it("takes a ring for a waiter, and for a guest who leaves unphotographed, never for a waiter who leaves", () => {
    expect(shoot(with_(actor("serveur")), head.x, head.y).wedding.rings).toBe(RINGS - 1);
    const leaving = { age: RISE + 2.99 };
    expect(step(with_(actor("oncle", leaving)), 0.05, rand).wedding.rings).toBe(RINGS - 1);
    expect(step(with_(actor("serveur", leaving)), 0.05, rand).wedding.rings).toBe(RINGS);
    expect(step(with_(actor("oncle", { ...leaving, shot: true })), 0.05, rand).wedding.rings).toBe(RINGS);
  });

  it("ends with the third ring", () => {
    const w = { ...with_(actor("serveur")), rings: 1 };
    expect(shoot(w, head.x, head.y).wedding.over).toBe(true);
  });

  it("gives a ring back for the couple caught at once", () => {
    const w = { ...with_(actor("couple")), rings: 2 };
    const r = shoot(w, head.x, head.y);
    expect(r.wedding.rings).toBe(3);
    expect(r.wedding.score).toBeGreaterThan(ROWS.mid.points * 6);
  });

  it("uses a frame even on an empty picture, then needs reloading", () => {
    expect(shoot(with_(), 10, 10).wedding.film).toBe(FILM - 1);
    const empty = { ...with_(actor("tante")), film: 0 };
    expect(shoot(empty, head.x, head.y).events).toEqual([{ type: "empty" }]);
    let w = reload(empty);
    expect(shoot(w, head.x, head.y).wedding).toBe(w);
    for (let i = 0; i < 12; i++) w = step(w, 0.1, rand).wedding;
    expect(w.film).toBe(FILM);
  });

  it("does not see someone still hidden behind the hedge", () => {
    const a = actor("tante", { age: 0.05 });
    expect(upOf(a)).toBeLessThan(0.45);
    expect(shoot(with_(a), head.x, head.y).events[0]!.type).toBe("nothing");
  });

  it("brings people out over time, never two on one spot", () => {
    let w = newWedding();
    let seed = 1;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let most = 0;
    for (let i = 0; i < 4000; i++) {
      w = { ...step(w, 0.05, r).wedding, rings: RINGS, over: false };
      expect(new Set(w.actors.map((a) => a.spot)).size).toBe(w.actors.length);
      most = Math.max(most, w.actors.length);
    }
    expect(most).toBeGreaterThan(2);
  });

  it("keeps six pictures in the album, with one ruined shot", () => {
    const shot = (kind: Kind, grade: Shot["grade"], points = 100): Shot => ({ kind, grade, points });
    const all = [shot("tante", "good"), shot("tante", "perfect", 300), shot("oncle", "blur", 50), shot("serveur", "waiter", -100), ...Array.from({ length: 8 }, () => shot("enfant", "good"))];
    const album = albumOf(all);
    expect(album).toHaveLength(6);
    expect(album[0]).toEqual(shot("tante", "perfect", 300));
    expect(album[5]!.grade).toBe("waiter");
  });
});
