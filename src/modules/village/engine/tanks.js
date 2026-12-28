import * as T from "three";
import { clamp, now, pick, still } from "./bricks";
import { say } from "./actors";
import { burst } from "./dust";
import { beside } from "./friends";
import { fishModel } from "./pets";
import { pour } from "./sound";
import { space } from "./space";
import { shout } from "./wildlife";
import { homeHere } from "./stairs";
import { world } from "./state";
import { sizeOf } from "../domain/house";
import { isTank, shoals } from "../domain/pets";

/**
 * The aquariums of the home I am in: the fish swim, come up when they are fed, and the water turns green after some days.
 * Nothing ever happens to the fish: green water is only an invitation to take the sponge.
 */

/** The water, inside each piece as it is drawn (furniture.js): from, to, bottom and surface. */
const WATER = {
  bocal: { x: [0.26, 0.74], y: [0.26, 0.74], z: [0.72, 1.02], round: true },
  aqua: { x: [0.16, 1.84], y: [0.16, 0.84], z: [0.6, 1.27] },
  grandaqua: { x: [0.12, 2.88], y: [0.12, 0.88], z: [0.6, 1.72] },
};
const CLEAR = new T.Color("#2496d8"),
  GREEN = new T.Color("#5d8f2e");
const SCRUB = 3400;

let tanks = [],
  made = "",
  scrub = null,
  done = () => {};
export const hearScrubbing = (f) => (done = f);

const clear = () => {
  for (const k of tanks) {
    space.remove(k.g);
    k.g.traverse((m) => {
      m.geometry?.dispose();
      if (m.userData.own) m.material.dispose();
    });
  }
  tanks = [];
};
function fill() {
  const h = world.edit ? null : homeHere();
  const key = h ? JSON.stringify([h.id, !!h.over, h.items.map((o, j) => (isTank(o.k) ? [j, o.k, o.x, o.y, o.r, h.dry.has(j)] : 0)).filter(Boolean), h.fish]) : "";
  if (key == made) return;
  const was = new Map(tanks.map((k) => [k.j, k.murk]));
  const same = made && h && made.startsWith(`["${h.id}",${!!h.over}`);
  made = key;
  clear();
  if (!h) return;
  // The fish are shared out between all the tanks of the house: those of the other floor swim there.
  const [all, first] = h.over ? [[...h.over, ...h.items], h.over.length] : [[...h.items, ...(h.top?.items ?? [])], 0];
  for (const [n, fish] of shoals(all, h.fish)) {
    const j = n - first;
    if (!h.items[j]) continue;
    const o = h.items[j],
      W = WATER[o.k],
      [w, d] = sizeOf(o),
      [fw, fd] = (o.r || 0) % 2 ? [d, w] : [w, d];
    const g = new T.Group(),
      inner = new T.Group();
    g.position.set(o.x + w / 2, 0, o.y + d / 2);
    g.rotation.y = (-(o.r || 0) * Math.PI) / 2;
    inner.position.set(-fw / 2, 0, -fd / 2);
    g.add(inner);
    const [sx, sy, sz] = [W.x[1] - W.x[0], W.y[1] - W.y[0], W.z[1] - W.z[0]];
    const water = new T.Mesh(W.round ? new T.SphereGeometry(0.5, 20, 14) : new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    water.userData.own = true;
    water.scale.set(sx, sz, sy);
    water.position.set(W.x[0] + sx / 2, W.z[0] + sz / 2, W.y[0] + sy / 2);
    water.renderOrder = 3;
    inner.add(water);
    const swim = fish.map((f, i) => {
      const m = fishModel(f.c),
        size = o.k == "bocal" ? 0.8 : o.k == "aqua" ? 1.15 : 1.5;
      m.scale.setScalar(size);
      inner.add(m);
      return { m, i, u: i * 2.4, a: 0, x: 0, y: 0 };
    });
    const green = h.dry.has(j);
    const k = { g, j, o, W, water, swim, murk: same && was.has(j) ? was.get(j) : green ? 1 : 0, green, fed: 0, at: { x: o.x + w / 2 - 0.5, y: o.y + d / 2 - 0.5 } };
    tint(k);
    space.add(g);
    tanks.push(k);
  }
}
const tint = (k) => {
  k.water.material.color.copy(CLEAR).lerp(GREEN, k.murk);
  k.water.material.opacity = 0.36 + k.murk * 0.4;
};

/** Every moment in a home. */
export function tanksLife(t, dt) {
  fill();
  if (scrub) scrubbing(t);
  if (!tanks.length) return;
  const s = t / 1000;
  for (const k of tanks) {
    const want = k.green ? 1 : 0;
    if (Math.abs(k.murk - want) > 0.003 && !(scrub?.k == k)) {
      k.murk += (want - k.murk) * Math.min(1, dt * 0.0012);
      tint(k);
    }
    const { W } = k,
      eats = k.fed > t;
    for (const f of k.swim) {
      const pace = eats ? 1.9 : 0.55 + (f.i % 3) * 0.12,
        margin = W.round ? 0.13 : 0.16,
        half = [(W.x[1] - W.x[0]) / 2 - margin, (W.y[1] - W.y[0]) / 2 - margin * 0.8, (W.z[1] - W.z[0]) / 2 - 0.1];
      if (!still || !f.set) f.u += (dt / 1000) * pace;
      f.set = true;
      const x = (W.x[0] + W.x[1]) / 2 + Math.sin(f.u + f.i) * half[0] * (eats ? 0.45 : 1),
        y = (W.y[0] + W.y[1]) / 2 + Math.sin(f.u * 1.37 + f.i * 2.1) * half[1],
        low = (W.z[0] + W.z[1]) / 2 + Math.sin(f.u * 0.61 + f.i * 1.7) * half[2],
        z = f.z == null ? low : f.z + ((eats ? W.z[1] - 0.1 : low) - f.z) * Math.min(1, dt * 0.003);
      const [dx, dy] = [x - f.x, y - f.y];
      if (Math.hypot(dx, dy) > 0.0002) {
        // It turns, it doesn't flip.
        let a = Math.atan2(-dy, dx) - f.a;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        f.a += a * Math.min(1, dt * 0.006);
      }
      Object.assign(f, { x, y, z });
      f.m.position.set(x, z, y);
      f.m.rotation.set(0, f.a, eats ? 0.35 : 0);
      f.m.userData.tail.rotation.y = still ? 0 : Math.sin(s * (eats ? 20 : 10) + f.i) * 0.5;
    }
  }
}

const tankAt = (j) => tanks.find((k) => k.j == j);
/** A pinch of flakes: they all come up. */
export function feed(o) {
  const k = tanks.find((q) => q.o.k == o.k && q.o.x == o.x && q.o.y == o.y);
  if (!k) return;
  const t = now(),
    top = k.W.z[1];
  burst(t, k.at.x + 0.5, k.at.y + 0.5, top + 0.3, { n: 12, colors: ["#e8743a", "#f2b04a", "#c9502c"], from: 0.12, wide: 0.1, up: 0.05, fall: 0.5, life: 1.3, size: 0.035 });
  if (!k.swim.length) return void setTimeout(() => say(world.me, "Il n'y a personne là-dedans…"), 700);
  k.fed = t + 6500;
  setTimeout(() => tanks.includes(k) && shout({ ...k.at, up: top - 0.6 }, pick(["Blop blop !", "Gloup.", "🫧", "Glou glou glou"]), 2200), 900);
}
/** The tank `j`, when its water is green: false when there is nothing to clean. */
export function scrubTank(j) {
  const h = homeHere(),
    o = h?.items[j],
    id = h?.dry.get(j);
  if (!o || !isTank(o.k) || !id) return false;
  const k = tankAt(j);
  if (!k) return false;
  beside(k.at, () => {
    if (scrub || !tanks.includes(k)) return;
    const t = now();
    scrub = { k, t, id, home: h.id, next: 0 };
    world.me.pat = t + SCRUB;
    world.me.rest = t + SCRUB + 2500;
    pour(SCRUB / 1000);
  });
  return true;
}
function scrubbing(t) {
  const { k, t: from, id, home } = scrub,
    u = clamp((t - from) / (still ? 500 : SCRUB), 0, 1);
  if (!tanks.includes(k) || world.edit || world.me.path) return void (scrub = null);
  k.murk = 1 - u;
  tint(k);
  if (t > scrub.next) {
    scrub.next = t + 120;
    burst(t, k.at.x + 0.5 + Math.sin(t * 0.006) * 0.4, k.at.y + 0.5, k.W.z[0] + 0.3 + u * 0.4, { n: 2, colors: ["#ffffff", "#d6f1ff", "#bfeaff"], from: 0.08, wide: 0.15, up: 0.5, fall: 0.1, life: 1, size: 0.06 });
  }
  if (u < 1) return;
  k.green = false;
  k.murk = 0;
  tint(k);
  scrub = null;
  burst(t, k.at.x + 0.5, k.at.y + 0.5, k.W.z[1], { n: 18, colors: ["#bfeaff", "#ffffff", "#fff3a8"], from: 0.2, wide: 0.5, up: 0.9, fall: 0.9, life: 1.6, size: 0.08 });
  shout({ ...k.at, up: k.W.z[1] - 0.6 }, pick(["On y voit clair !", "✨", "Oh, il y a un dehors !"]), 2600);
  homeHere()?.dry.delete(k.j);
  done(home, id);
}
