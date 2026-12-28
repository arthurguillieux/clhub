import { CLIMBS, footOf, stairCells, STAIRS, WELL } from "../domain/house";
import { seedOf } from "../domain/look";
import { upstairs } from "../domain/storey";
import { clamp, now } from "./bricks";
import { walk } from "./actors";
import { beside } from "./friends";
import { world } from "./state";

/** The two floors of a house: which one is on stage, and the staircase between them. */

/** From one floor to the other: the walls of the ground floor stop there. */
export const HIGH = 2.9;
const above = new WeakMap();
/** The floor above, with what the engine knows of this home; null without a staircase. */
export function topOf(h) {
  if (!h) return null;
  if (!above.has(h)) {
    const v = upstairs(h);
    above.set(h, v && { ...h, ...v, dry: h.dryAbove });
  }
  return above.get(h);
}
/** The home I am in, as it is on this floor. */
export const homeHere = () => {
  const { t, i, up } = world.scene,
    h = t == "home" ? world.homes[i] : null;
  return (up && topOf(h)) || h;
};
/** Children and cats that live by themselves go up and down: the same ones on the same floor for everybody. */
export const onThisFloor = (id, h = world.homes[world.scene.i]) => {
  const up = !!topOf(h) && (seedOf(id) + Math.floor(Date.now() / 1_200_000)) % 2 == 1;
  return up == !!world.scene.up;
};

const stairsHere = () => homeHere()?.items.find((o) => o.k == (world.scene.up ? WELL : STAIRS));
/** How high one stands at this place of the floor: on a step, or not. */
export function stairLift(o, up) {
  const [x0, y0] = stairCells(o)[0],
    [dx, dy] = CLIMBS[o.r % 4];
  return (x, y) => {
    const along = (x - x0) * dx + (y - y0) * dy;
    if (Math.abs((x - x0) * dy - (y - y0) * dx) > 0.55 || along < -0.5 || along > 3.5) return 0;
    return clamp((along + 0.5) / 3, 0, 1) * HIGH - (up ? HIGH : 0);
  };
}

let steps = null;
/** On the staircase: nothing else until the other floor. */
export const climbing = () => !!steps && world.scene.t == "home" && now() - steps < 9000;
export const offStairs = () => (steps = null);
/** I go to the staircase, up or down it, then `go` where it leads, onto this cell. */
export function takeStairs(go) {
  const o = stairsHere();
  if (!o || climbing()) return;
  const { me } = world,
    { i, up } = world.scene,
    all = stairCells(o),
    foot = footOf(o),
    [from, way, to] = up ? [all.at(-1), all.slice(0, -1).reverse(), foot] : [foot, all, all.at(-1)];
  beside(null, () => {
    if (Math.hypot(me.x - from[0], me.y - from[1]) > 1.2) return;
    steps = now();
    me.path = [from, ...way].map((c) => [...c]);
    me.there = {
      q: null,
      then: () => {
        steps = null;
        go({ t: "home", i, up: !up }, to);
      },
    };
  });
  if (Math.hypot(me.x - from[0], me.y - from[1]) > 0.3) walk(me, ...from);
}

// ───────── Its drawing ─────────

const N = 12,
  RISE = HIGH / N,
  WOOD = "#a8703f",
  DARK = "#8a5a35",
  PALE = "#fbf7ee";
/** At r = 0: the first step to the south, the landing to the north. */
export function drawStairs(b) {
  for (let n = 0; n < N; n++) {
    const y = 4 - (n + 1) * 0.25,
      z = (n + 1) * RISE;
    b.box(0.05, y - 0.03, z - 0.07, 0.9, 0.31, 0.07, WOOD, "m", 0.015);
    if (n) b.box(0.1, y + 0.23, z - RISE, 0.8, 0.03, RISE - 0.06, PALE, "m", 0);
  }
  for (const x of [0.07, 0.93]) {
    b.rod([x, 3.95, 0.04], [x, 1, HIGH - 0.13], 0.075, DARK, "m", 8);
    b.rod([x, 0.07, 0], [x, 0.07, HIGH - 0.1], 0.055, DARK, "m", 8).rod([x, 1, 0], [x, 1, HIGH - 0.1], 0.055, DARK, "m", 8);
    b.rod([x, 3.86, RISE + 0.86], [x, 1, HIGH + 0.82], 0.04, WOOD, "m", 8);
    for (let n = 0; n < N; n += 2) {
      const y = 3.86 - n * 0.25;
      b.rod([x, y, (n + 1) * RISE - 0.04], [x, y, (n + 1) * RISE + 0.86], n ? 0.022 : 0.05, n ? PALE : DARK, "m", 6);
    }
    b.sph(x, 3.86, RISE + 0.92, 0.075, DARK, "m", 1, 1, 1, 10);
  }
  b.box(0.02, 0, HIGH - 0.12, 0.96, 1.02, 0.12, WOOD, "m", 0.02);
}
/** The well upstairs: the steps going down, between its rails. The floor stops around it (scenes.js). */
export function drawWell(b) {
  const deep = "#5d4636";
  b.box(0, 1, -HIGH - 0.05, 1, 3, 0.05, deep, "m", 0).box(0, 1, -HIGH, 0.03, 3, HIGH - 0.02, shadeOf(0), "pl", 0).box(0.97, 1, -HIGH, 0.03, 3, HIGH - 0.02, shadeOf(1), "pl", 0);
  b.box(0, 0.97, -HIGH, 1, 0.03, HIGH - 0.1, shadeOf(1), "pl", 0).box(0, 3.97, -HIGH, 1, 0.03, HIGH - 0.02, shadeOf(1), "pl", 0);
  for (let n = 0; n < N - 1; n++) {
    const y = 1 + n * 0.25,
      z = -(n + 1) * RISE;
    b.box(0.04, y, z - 0.07, 0.92, 0.29, 0.07, WOOD, "m", 0.015).box(0.06, y - 0.01, z, 0.88, 0.03, RISE - 0.06, PALE, "m", 0);
  }
  const rail = (p, q) => {
    b.rod([...p, 0.86], [...q, 0.86], 0.04, WOOD, "m", 8);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.round(l / 0.25);
    for (let i = 1; i < n; i++) b.rod([p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n, 0], [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n, 0.86], 0.02, PALE, "m", 6);
  };
  const [w, e, n, s] = [0.03, 0.97, 1.02, 3.97];
  rail([w, n], [w, s]);
  rail([w, s], [e, s]);
  rail([e, n], [e, s]);
  for (const [x, y] of [[w, n], [e, n], [w, s], [e, s]]) b.rod([x, y, 0], [x, y, 0.9], 0.05, DARK, "m", 8).sph(x, y, 0.94, 0.07, DARK, "m", 1, 1, 1, 10);
}
const shadeOf = (n) => ["#d8cbb8", "#c4b5a0"][n];
