import { clamp, now, pick, still } from "./bricks";
import { enter, free, leaveStage, reached, say, somewhere, stand, walk } from "./actors";
import { homeHere, onThisFloor } from "./stairs";
import { world } from "./state";
import { catWhere, SPEECHES } from "../domain/pets";
import { sizeOf } from "../domain/house";

/**
 * The life of the cats. They come and go in the village and in the houses, the same ones in the same place on every
 * screen; indoors they choose the bed, the sofa or the rug. A dog that meets one plays with it.
 */

/** Where a cat lies down, and how high that is. */
const PERCHES = { canape: 0.5, fauteuil: 0.52, lit: 0.62, pouf: 0.42, tapis: 0.05 };
const HOP = 340;

const all = () => [...world.homes.flatMap((h) => h.cats), ...(world.strays ?? [])];
const hourHere = () => new Date().getHours();
const placeOf = (q) => catWhere(q.id, q.homeId, world.homes.map((h) => h.id), Date.now(), hourHere());
const isHere = (q) => {
  const { t, i } = world.scene,
    at = placeOf(q);
  return t == "village" ? at == "out" : t == "home" && at == world.homes[i]?.id && onThisFloor(q.id);
};
const doorstep = (q) => {
  // The cat of the village has a door of its own, in the children's park.
  if (q.den && world.scene.t == "village" && reached(q.den)) return q.den;
  const h = world.homes.findIndex((o) => o.id == q.homeId),
    gate = world.scene.t == "home" ? null : world.gates[h];
  return gate && reached(gate) ? gate : somewhere();
};
const gone = (q) => {
  leaveStage(q);
  world.cast = world.cast.filter((z) => z != q);
};

/** At night, the cat of the village sleeps before its little house. */
const abroad = (q) => q.den && world.scene.t == "village" && (hourHere() >= 22 || hourHere() < 7);

let checked = 0,
  scene = "";
/** Who comes, who goes. */
export function catsLife(t) {
  const here = world.scene.t + world.scene.i + !!world.scene.up;
  if (scene != here) checked = 0;
  if (t > checked) {
    checked = t + 5000;
    const settled = scene != here;
    scene = here;
    for (const q of all()) {
      const on = world.cast.includes(q),
        should = isHere(q) && !world.edit;
      if (should && !on) {
        Object.assign(q, { mode: "", till: t + 1500, up: 0, perch: null, hop: null, leaves: false, pace: 0, play: 0, but: null, heels: false });
        // Already there when I arrive; seen coming afterwards.
        enter(q, ...(settled && !(q.den && (abroad(q) || Math.random() < 0.5)) ? somewhere() : doorstep(q)));
        if (abroad(q)) Object.assign(q, { mode: "dodo", a: 0.4, till: t + 1e9 });
      } else if (!should && on && !q.leaves) {
        q.leaves = true;
        if (world.edit) gone(q);
        else down(q, () => walk(q, ...doorstep(q)));
      }
    }
  }
  for (const q of world.cast.filter((z) => z.cat)) {
    hopping(q, t);
    if (q.leaves && !q.path && !q.hop && !(q.play > t)) gone(q);
  }
  romps(t);
}

// ───────── Up on the bed ─────────

function hop(q, x, y, up, then) {
  if (still) {
    Object.assign(q, { x, y, up });
    stand(q);
    return then?.();
  }
  q.hop = { x0: q.x, y0: q.y, u0: q.up || 0, x, y, up, t: now(), then };
  if (Math.hypot(x - q.x, y - q.y) > 0.05) q.a = Math.atan2(x - q.x, y - q.y);
}
function hopping(q, t) {
  const h = q.hop;
  if (!h) return;
  const k = clamp((t - h.t) / HOP, 0, 1);
  q.x = h.x0 + (h.x - h.x0) * k;
  q.y = h.y0 + (h.y - h.y0) * k;
  q.up = h.u0 + (h.up - h.u0) * k + Math.sin(k * Math.PI) * 0.22;
  stand(q);
  if (k < 1) return;
  q.up = h.up;
  q.hop = null;
  h.then?.();
}
/** Back on the floor first, when it is up somewhere. */
export function down(q, then) {
  if (!q.perch) return then();
  const [x, y] = q.perch.from;
  q.perch = null;
  q.mode = "";
  hop(q, x, y, 0, then);
}
/** A place to lie down here, that nobody uses, and the cell from which one jumps on it. */
function findPerch(q) {
  const items = homeHere()?.items ?? [];
  const taken = (o) => world.cast.some((z) => z != q && ((z.job?.o && z.job.o.k == o.k && z.job.o.x == o.x && z.job.o.y == o.y) || z.perch?.o == o));
  const o = pick(items.filter((o) => PERCHES[o.k] != null && !taken(o)));
  if (!o) return null;
  const [w, d] = sizeOf(o),
    cells = [];
  for (let x = o.x - 1; x <= o.x + w; x++) for (let y = o.y - 1; y <= o.y + d; y++) if ((x < o.x || x >= o.x + w || y < o.y || y >= o.y + d) && reached([x, y]) && free(x, y)) cells.push([x, y]);
  if (!cells.length) return null;
  const from = cells.sort((a, b) => Math.hypot(a[0] - q.x, a[1] - q.y) - Math.hypot(b[0] - q.x, b[1] - q.y))[0];
  return { o, from, x: o.x + w / 2 - 0.5, y: o.y + d / 2 - 0.5, up: PERCHES[o.k] };
}

/** What it feels like doing next; called when it stands still with nothing left to do. */
export function catMind(q, t) {
  if (q.hop || q.leaves || q.play > t) return;
  if (q.goes) {
    const p = q.goes;
    q.goes = null;
    // Someone may have sat down meanwhile.
    if (Math.hypot(q.x - p.from[0], q.y - p.from[1]) < 0.6) {
      q.perch = p;
      q.till = t + 1e9;
      return hop(q, p.x, p.y, p.up, () => {
        q.mode = Math.random() < 0.75 ? "dodo" : "assis";
        // Along it, whichever way it stands.
        const [w, d] = sizeOf(p.o);
        if (w != d) q.a = w > d ? Math.PI / 2 : 0;
        q.till = now() + 16_000 + Math.random() * 26_000;
      });
    }
  }
  if (t < (q.till || 0) || still || world.edit) return;
  const r = Math.random();
  if (q.perch) return down(q, () => (q.till = now() + 1200));
  q.mode = "";
  q.vif = 0.9;
  if (world.scene.t == "home" && r < 0.6) {
    const p = findPerch(q);
    if (p) {
      q.goes = p;
      return walk(q, ...p.from);
    }
  }
  if (r < 0.75) {
    q.mode = r < 0.68 ? "assis" : "dodo";
    q.till = t + 6000 + Math.random() * 9000;
    if (Math.random() < 0.3) say(q, pick(q.den ? SPEECHES : ["Miaou", "Mrrr ?", "Miaou ?"]), q.den ? 3600 : 1800);
    return;
  }
  q.till = t + 1500;
  if (world.scene.t != "village") return walk(q, ...somewhere());
  // Over the lawns, a little further each time.
  for (let i = 0; i < 16; i++) {
    const c = [Math.round(q.x + (Math.random() * 2 - 1) * 11), Math.round(q.y + (Math.random() * 2 - 1) * 11)];
    if (reached(c) && c[1] > -8 && Math.hypot(c[0] - q.x, c[1] - q.y) > 3) return walk(q, ...c);
  }
}

// ───────── Friends ─────────

const LASTS = 8000,
  AGAIN = 50_000;
let romp = null,
  quiet = 0;
const busy = (q, t) => q.play > t || q.joy > t || q.tag > t || q.hop || q.leaves || q.perch || q.rest > t;
/** Two animals that play: one runs around, the other after it, then the other way round. */
export function playTogether(a, b, t, over) {
  if (romp || t < quiet) return false;
  romp = { a, b, till: t + LASTS, next: 0, n: 0, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, over };
  for (const q of [a, b]) Object.assign(q, { play: t + LASTS, path: null, mode: "", but: null, sits: 0 });
  return true;
}
export const playing = (q) => !!romp && (romp.a == q || romp.b == q);
function endRomp(t) {
  const { a, b, over } = romp;
  romp = null;
  quiet = t + AGAIN;
  for (const q of [a, b]) Object.assign(q, { play: 0, pace: 0, till: t + 2500, path: null, mode: q.dog ? "assis" : "sit" });
  over?.();
}
function romps(t) {
  if (romp) {
    const { a, b } = romp,
      // Called back by its master, or gone: the game is over.
      here = (q) => !q.dog || (world.cast.includes(q) && q.play > t);
    if (t > romp.till || world.edit || !here(a) || !here(b)) return endRomp(t);
    if (t < romp.next || still) return;
    romp.next = t + 850;
    const [first, second] = romp.n++ % 6 < 3 ? [a, b] : [b, a];
    // Every third time they stop, nose to nose, and jump.
    if (romp.n % 3 == 0) {
      for (const [q, o] of [[a, b], [b, a]]) {
        q.path = null;
        q.a = Math.atan2(o.x - q.x, o.y - q.y);
        if (q.dog) Object.assign(q, { joy: t + 800, glee: 2 });
      }
      return;
    }
    const u = romp.n * 1.9;
    let to = [Math.round(romp.x + Math.cos(u) * 2.4), Math.round(romp.y + Math.sin(u) * 2.4)];
    if (!reached(to)) to = [Math.round(romp.x), Math.round(romp.y)];
    for (const q of [first, second]) q.pace = 0.0052;
    if (reached(to)) {
      walk(first, ...to);
      walk(second, Math.round(first.x), Math.round(first.y));
    }
    return;
  }
  if (t < quiet || world.edit || !["village", "home"].includes(world.scene.t)) return;
  const cats = world.cast.filter((q) => q.cat && !busy(q, t) && q.mode != "dodo");
  if (!cats.length) return;
  for (const d of world.cast) {
    if (!d.dog || d.cat || busy(d, t) || d.mode == "dodo") continue;
    const c = cats.find((q) => Math.hypot(q.x - d.x, q.y - d.y) < 3.2);
    if (c) return void playTogether(c, d, t, () => (say(c, "❤️", 1800), say(d, "❤️", 1800)));
  }
}
