import * as T from "three";
import { still } from "./bricks";
import { lotusLamp, POOL } from "./spring";
import { world } from "./state";

/** The lights on the water of the Source: those the members laid there, for someone or for everybody (data/lights.ts). */

const [px, py] = POOL;
const WATER = 0.66;
/** Where they stay: far enough from the lotuses that grow there, from whoever bathes, and from one another. */
const SPOTS = (() => {
  const taken = [[2.5, 3.4], [0.7, 3.5], [4.1, 2.8], [5.6, 3.3], [3.3, 1.6]].map(([a, r]) => [Math.cos(a) * r, Math.sin(a) * r, 0.78]),
    out = [];
  for (let i = 1; i < 400 && out.length < 24; i++) {
    const r = 0.5 + 3.4 * Math.sqrt((i * 0.754877) % 1),
      a = i * 2.39996,
      p = [Math.cos(a) * r, Math.sin(a) * r];
    if (Math.hypot(p[0], p[1] - 1.1) < 1 || taken.some(([x, y, d]) => Math.hypot(x - p[0], y - p[1]) < d)) continue;
    taken.push([...p, 0.66]);
    out.push(p);
  }
  return out;
})();
const rankOf = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % SPOTS.length;

const group = new T.Group();
group.userData.kept = true;
let lamp = null;
let shown = null;
let floating = [];
const ball = new T.SphereGeometry(0.42, 8, 6);
const unseen = new T.MeshBasicMaterial();
/** Those of the moment, in the scene; one that wasn't there a moment ago comes from the edge. */
function lay() {
  lamp ??= lotusLamp();
  const before = shown && new Set(floating.map((f) => f.id)),
    free = new Set(SPOTS.keys());
  shown = world.lights;
  group.clear();
  floating = shown.slice(-SPOTS.length).map(({ id }) => {
    let n = rankOf(id);
    while (!free.has(n)) n = (n + 1) % SPOTS.length;
    free.delete(n);
    const g = lamp.clone(),
      touch = new T.Mesh(ball, unseen);
    // Never drawn, always felt: a lamp is small under a finger.
    touch.visible = false;
    g.add(touch);
    g.userData = { t: "light:" + id };
    g.scale.setScalar(1.15);
    group.add(g);
    return { id, g, at: SPOTS[n], n, k: before && !before.has(id) && !still ? 0 : 1 };
  });
  float(0, 0);
}
export function afloat() {
  // Whoever comes in finds them where they are.
  shown = null;
  lay();
  return group;
}
export function float(t, s) {
  if (shown != world.lights) return lay();
  for (const f of floating) {
    f.k = Math.min(1, f.k + s / 4);
    const e = f.k * f.k * (3 - 2 * f.k),
      x = f.at[0] * e + Math.sin(t * 0.19 + f.n) * 0.09,
      y = f.at[1] * e + (1 - e) * (POOL[2] - 0.6) + Math.cos(t * 0.16 + f.n * 2) * 0.09;
    f.g.position.set(px + x, WATER + Math.sin(t * 0.9 + f.n) * 0.012, py + y);
    f.g.rotation.y = Math.sin(t * 0.11 + f.n) * 0.6;
  }
}
