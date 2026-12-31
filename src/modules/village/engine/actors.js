import { pedal, speedOf } from "./bike";
import * as T from "three";
import { cellsOf, deckAt } from "../domain/house";
import { PLOT } from "../domain/lots";
import { CAPUCHIN, SEKHMET } from "../domain/look";
import { rise } from "../domain/wild";
import { overFence, playAt } from "../domain/playground";
import { parkLift } from "./park";
import { rideOn } from "./playthings";
import { homeHere } from "./stairs";
import { bend, clamp, now, pick, radial, still, tex } from "./bricks";
import { knit, unravel } from "./knit";
import { dogModel, villager } from "./people";
import { costumed } from "./costumes";
import { catModel } from "./pets";
import { bfs } from "./scenes";
import { space, target, wholeDistance } from "./space";
import { world } from "./state";

/** Those on stage: members, children, dogs. How they stand, walk, bump into things and talk. */

export const shadow = new T.Mesh(
  new T.CircleGeometry(0.52, 24),
  bend(new T.MeshBasicMaterial({ map: tex(radial, 1, 128), color: "#17142c", transparent: true, opacity: 0.62, depthWrite: false })),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.03;

/**
 * There is one under everybody: they are drawn in one stroke, each where its own spot on the ground is. `spots`: those, on a
 * layer nobody looks at; whoever hides, sits or grows takes theirs along.
 */
const spots = new Set();
const UNSEEN = 31;
const under = () => {
  const o = shadow.clone();
  o.layers.set(UNSEEN);
  spots.add(o);
  return o;
};
let all = null;
let room = 0;
const R = 0.52,
  CORNERS = [[-R, -R], [R, -R], [R, R], [-R, -R], [R, R], [-R, R]];
/** Once everything is in its place, and before it is drawn. */
export function layShadows() {
  if (spots.size > room) {
    room = Math.ceil(spots.size / 32) * 32;
    all?.geometry.dispose();
    const g = new T.BufferGeometry(),
      uv = new Float32Array(room * 12);
    for (let i = 0; i < room * 6; i++) CORNERS[i % 6].forEach((v, k) => (uv[i * 2 + k] = v / R / 2 + 0.5));
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(room * 18), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    all ??= new T.Mesh(g, shadow.material);
    all.geometry = g;
    all.frustumCulled = false;
    all.raycast = () => {};
    // On the ground: under all else one can see through.
    all.renderOrder = -1;
  }
  if (!all) return;
  if (!all.parent) space.add(all);
  const at = all.geometry.attributes.position,
    p = at.array;
  let n = 0;
  for (const o of spots) {
    let g = o;
    while (g && g != space && g.visible) g = g.parent;
    if (g != space) continue;
    const e = o.matrixWorld.elements;
    for (const [x, y] of CORNERS) {
      p[n++] = e[0] * x + e[4] * y + e[12];
      p[n++] = e[1] * x + e[5] * y + e[13];
      p[n++] = e[2] * x + e[6] * y + e[14];
    }
  }
  all.geometry.setDrawRange(0, n / 3);
  at.updateRange.count = n;
  at.needsUpdate = n > 0;
}

/** The layer of the page that holds the names and the bubbles; village.js sets it. */
export const layer = { el: null };
const tag = (cls) => {
  const e = document.createElement("span");
  e.className = "vg-lb " + cls;
  layer.el.append(e);
  return e;
};

const sizeOnStage = (q) => (world.scene.t == "village" ? 0.84 : 1) * (q.kid ? 0.74 : q.cat ? 0.47 : q.dog ? 0.7 : 1);
/** Under so great a head, raised arms go up on either side of it: the higher, the wider. */
export function spread(q) {
  const { A, wide } = q.g.userData;
  if (!wide) return;
  for (const a of A) {
    a.userData.z ??= a.rotation.z;
    const up = Math.min(1, Math.max(0, -1.4 - a.rotation.x));
    a.rotation.z = a.userData.z + (Math.sign(a.userData.z) * wide - a.userData.z) * up;
  }
}
/**
 * Sekhmet's dresses don't bend by themselves, as legs do; the capuchin has a tail behind him, a cloak and a hat: at rest, the
 * first is another figure, the second puts away what is in the way (capuchin.js).
 */
const RESTS = {
  [SEKHMET]: { sit: "chair", orgue: "chair" },
  [CAPUCHIN]: { sit: "chair", orgue: "chair", bath: "bed", lie: "bed", curl: "bed" },
};
export function fold(q) {
  const rests = (q.job?.on && RESTS[q.o?.es]?.[q.job.how?.pose]) || null;
  if (q.g?.userData.rest) return q.g.userData.rest(rests);
  if (rests == (q.folded ?? null) || !q.g) return;
  q.folded = rests;
  dress(q);
}
/** Dresses someone (again if their look has changed), and gives them a name and a bubble. */
export function dress(q) {
  // Hands free for the weapons of the tower; a dress that folds, for who sits in one.
  const o = world.scene.t == "tour" && q.o.sm != null ? { ...q.o, sm: 3 } : q.folded ? { ...q.o, pose: q.folded } : q.o,
    look = JSON.stringify(o);
  if (!q.g || q.worn != look) {
    if (q.g) undress(q);
    q.g = q.cat ? catModel(q.o.coat) : q.dog ? dogModel(q.o.coat) : (q.make?.() ?? (o.cos != null ? costumed(o) : villager(o)));
    q.g.traverse((m) => (m.castShadow = false));
    knit(q.g);
    q.g.add(under());
    q.worn = look;
  }
  space.add(q.g);
  q.g.scale.setScalar(sizeOnStage(q));
  if (!q.e?.isConnected) {
    q.e = tag("vg-nm" + (q == world.me ? " vg-me" : ""));
    q.b = tag("vg-bub");
    q.b.hidden = true;
  }
  voiced(q);
  label(q);
  stand(q);
}
/** Over someone, the line they wrote. */
export function voiced(q) {
  if (!q.b) return;
  const text = world.voices[q.id];
  if (text) {
    q.b.textContent = text;
    q.b.classList.remove("vg-heart");
    q.sayT = 0;
    q.b.hidden = false;
  } else if (q.b.classList.contains("vg-voice")) q.b.hidden = true;
  q.b.classList.toggle("vg-voice", !!text);
  const aside = text && world.asides[q.id];
  q.b.classList.toggle("vg-aside", !!aside);
  if (aside) q.b.dataset.to = aside;
}
/** Under someone: their name; in the band, a green dot and where they are too. */
export function label(q) {
  if (!q.e) return;
  const band = world.scene.t == "band";
  q.e.textContent = q.dog && band ? "" : band && q != world.me && q.doing && world.width > 640 ? `${q.n}, ${q.doing}` : q.n;
  if (band && !q.dog) q.e.prepend(document.createElement("i"));
}
function undress(q) {
  space.remove(q.g);
  unravel(q.g);
  q.g.traverse((m) => (spots.delete(m), m.geometry && m.geometry != shadow.geometry && m.geometry.dispose()));
  q.g = null;
}
/** Off the stage; `forGood` when they won't be back. */
export function leaveStage(q, forGood) {
  q.path = null;
  q.sayT = 0;
  q.dance = q.joy = q.tag = 0;
  q.there = q.toPlay = null;
  // Hidden from an eye right behind them (library.js): not in the next place.
  if (q.g) space.remove(q.g), (q.g.visible = true);
  if (forGood && q.g) undress(q);
  q.e?.remove();
  q.b?.remove();
  q.e = q.b = null;
}

/** Over the pickets of the children's park, in one light step. */
function fenceLift(x, y) {
  if (world.play == null) return 0;
  const o = playAt(world.play);
  return overFence(x + 0.5 - o.x, y + 0.5 - o.y);
}
/** On a terrace or on the bandstand, one stands on its boards. */
const onDeck = ({ x, y }) => {
  const lift = parkLift(x, y) || fenceLift(x, y);
  if (lift) return lift;
  for (let i = 0; i < world.lots.length; i++) {
    const u = x + 0.5 - world.lots[i][0],
      v = y + 0.5 - world.lots[i][1];
    if (u >= 0 && v >= 0 && u < PLOT && v < PLOT) return world.homes[i]?.yard.length ? deckAt(world.homes[i], u, v) : 0;
  }
  return 0;
};
export const stand = (q) => {
  if (rideOn(q)) return;
  // What they stand on: a terrace, the hill.
  q.base = world.scene.t == "village" ? onDeck(q) + rise(q.x + 0.5, q.y + 0.5) : (world.stage.lift?.(q.x, q.y, q) ?? 0);
  q.g.position.set(q.x + 0.5, (world.scene.t == "village" ? 0.09 : 0.02) + q.base + (q.up || 0), q.y + 0.5);
  q.g.rotation.y = q.a;
};
export const turnTo = (q, a, dt) => {
  let d = (a - q.a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  q.a += d * Math.min(1, dt * 0.013);
};

// ───────── Where one can be ─────────

export const free = (x, y) => {
  const s = world.stage;
  return x >= (s.x0 || 0) && y >= (s.y0 || 0) && x < s.w && y < s.h && s.ok(x, y) && !s.bl.has(x + "," + y);
};
/** Free of any decoration too: one may walk through those, but nobody stops there, and paths go around when they can. */
const clearOf = (x, y) => free(x, y) && !world.stage.soft?.has(x + "," + y);
const cellUnder = (q) => [Math.floor(q.x + 0.5), Math.floor(q.y + 0.5)];

const flood = (c) => {
  const s = new Set();
  if (!free(...c)) return s;
  const l = [c];
  s.add(c + "");
  for (const a of l)
    for (const [i, j] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const n = [a[0] + i, a[1] + j];
      if (!s.has(n + "") && free(...n) && world.stage.pass(a, n)) {
        s.add(n + "");
        l.push(n);
      }
    }
  return s;
};

/** The cells that can really be reached on foot from the way in. */
export function openWays(from) {
  const ways = (world.stage.ways = from ? flood(from.map((v) => Math.floor(v + 0.5))) : null);
  world.stage.reach = ways && new Set([...ways].filter((c) => !world.stage.soft?.has(c)));
}
/** Can one get there on foot, and stand there? */
export const reached = (c) => !!world.stage.reach?.has(c + "");
/** The cell nearest to there where one can stand. */
export const nearest = (x, y) => {
  let best = null,
    least = 1e9;
  for (const k of world.stage.reach) {
    const [a, c] = k.split(",").map(Number),
      e = Math.hypot(a - x, c - y);
    if (e < least) {
      least = e;
      best = [a, c];
    }
  }
  return best;
};
/** Someone left where one can't be (a piece moved, a room taken away) comes back to the nearest place. */
export const bringBack = (q) => {
  const { reach, ways } = world.stage;
  if (!reach?.size || q.mode == "dodo" || (q.job?.on && q.job.seat) || ways.has(cellUnder(q) + "")) return;
  [q.x, q.y] = nearest(q.x, q.y);
  q.path = null;
  if (q.g) stand(q);
};
const inTheMiddle = ([x, y]) => x > -6 && x < 49 && y > -6 && y < 49;
/** A free cell at random. */
export const somewhere = () => {
  const { reach } = world.stage;
  const alone = (c) => !world.cast.some((q) => Math.round(q.x) == c[0] && Math.round(q.y) == c[1]);
  if (reach?.size) {
    const all = [...reach];
    for (let i = 0; i < 60; i++) {
      const c = pick(all).split(",").map(Number);
      if ((world.scene.t != "village" || inTheMiddle(c)) && alone(c)) return c;
    }
  }
  return [Math.round(world.me.x), Math.round(world.me.y)];
};

export const enter = (q, x, y) => {
  const { reach } = world.stage;
  const at = [Math.round(x), Math.round(y)];
  if (!free(...at) || (reach?.size && !reach.has(at + ""))) [x, y] = somewhere();
  Object.assign(q, { x, y, a: 0.6, path: null, job: null, up: 0, rest: undefined, off: false });
  if (!world.cast.includes(q)) world.cast.push(q);
  dress(q);
};

// ───────── What one does ─────────

/** Walks there, or as near as can be. */
export function walk(q, tx, ty, byHand) {
  const seated = q.job?.on && q.job.seat ? q.job.cell : null;
  q.job = null;
  const from = seated ?? [Math.round(q.x), Math.round(q.y)],
    way = (open) => bfs(from, [tx, ty], (n, a) => open(...n) && world.stage.pass(a, n), 1);
  let open = clearOf,
    p = way(open);
  // Around the decorations; through them if that's the only way.
  if (String(p[p.length - 1] ?? from) != [tx, ty] + "") p = way((open = free));
  if (world.scene.t != "band") p = straight(seated ?? [q.x, q.y], p, open);
  if (seated) p.unshift(seated);
  q.byHand = !!byHand;
  if (still && p.length) {
    [q.x, q.y] = p[p.length - 1];
    stand(q);
  } else q.path = p.length ? p : null;
  if (byHand && world.scene.t != "band" && target.d < wholeDistance() * 0.8) target.follow = true;
}
export const say = (q, text, ms = 2300) => {
  // What they wrote themselves isn't covered by a passing « ❤️ ».
  if (!world.cast.includes(q) || !q.b || world.voices[q.id]) return;
  q.b.textContent = text;
  // A heart floats up by itself, without a bubble.
  q.b.classList.remove("vg-heart");
  void q.b.offsetWidth;
  q.b.classList.toggle("vg-heart", text == "❤️");
  q.b.hidden = false;
  q.sayT = now() + ms;
};
export const dance = (q, ms) => {
  if (world.cast.includes(q)) q.dance = now() + ms;
};

/** How wide one is, and how one slides along what one bumps into. */
const RC0 = 0.27;
const squeeze = (cx, cy) => {
  for (let n = 0; n < 3; n++) {
    const i0 = Math.floor(cx),
      j0 = Math.floor(cy);
    let mv = 0;
    const pousse = (x0, y0, x1, y1) => {
      const px = clamp(cx, x0, x1),
        py = clamp(cy, y0, y1),
        dx = cx - px,
        dy = cy - py,
        d = Math.hypot(dx, dy);
      if (d < RC0 && d > 1e-6) {
        cx += (dx / d) * (RC0 - d);
        cy += (dy / d) * (RC0 - d);
        mv = 1;
      }
    };
    for (let i = i0 - 1; i <= i0 + 1; i++)
      for (let j = j0 - 1; j <= j0 + 1; j++) {
        const f = free(i, j);
        if (!f) {
          if (i != i0 || j != j0) pousse(i, j, i + 1, j + 1);
          continue;
        }
        if (i <= i0 && free(i + 1, j) && !world.stage.pass([i, j], [i + 1, j])) pousse(i + 1, j, i + 1, j + 1);
        if (j <= j0 && free(i, j + 1) && !world.stage.pass([i, j], [i, j + 1])) pousse(i, j + 1, i + 1, j + 1);
      }
    if (!mv) break;
  }
  return [cx, cy];
};
/** Is the way clear, as the crow flies? */
const clear = ([x0, y0], [x1, y1], open) => {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.12);
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n + 0.5,
      y = y0 + ((y1 - y0) * i) / n + 0.5;
    if (!open(Math.floor(x), Math.floor(y))) return false;
    const [a, b] = squeeze(x, y);
    if (Math.hypot(a - x, b - y) > 0.02) return false;
  }
  return true;
};
/** The same way without its right angles: straight on wherever nothing stands in between. */
const straight = (from, p, open) => {
  const out = [];
  let a = from;
  for (let i = 0; i < p.length; ) {
    let j = Math.min(p.length - 1, i + 16);
    while (j > i && !clear(a, p[j], open)) j--;
    out.push((a = p[j]));
    i = j + 1;
  }
  return out;
};

/** One step by hand, sliding along the walls; false when stuck. */
export function push(q, dx, dy) {
  bringBack(q);
  const l = Math.hypot(dx, dy),
    n = Math.max(1, Math.ceil(l / 0.09)),
    x0 = q.x,
    y0 = q.y;
  for (let s = 0; s < n; s++) {
    const a = [Math.floor(q.x + 0.5), Math.floor(q.y + 0.5)];
    for (const [u, v] of [
      [dx, dy],
      [dx, 0],
      [0, dy],
    ]) {
      const [cx, cy] = squeeze(q.x + 0.5 + u / n, q.y + 0.5 + v / n),
        b = [Math.floor(cx), Math.floor(cy)];
      if (
        !free(...b) ||
        (a + "" != b + "" &&
          (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) == 1
            ? !world.stage.pass(a, b)
            : !(
                (free(b[0], a[1]) && world.stage.pass(a, [b[0], a[1]]) && world.stage.pass([b[0], a[1]], b)) ||
                (free(a[0], b[1]) && world.stage.pass(a, [a[0], b[1]]) && world.stage.pass([a[0], b[1]], b))
              )))
      )
        continue;
      q.x = cx - 0.5;
      q.y = cy - 0.5;
      break;
    }
  }
  return Math.hypot(q.x - x0, q.y - y0) > l * 0.08;
}

/** How fast one goes, in cells a millisecond. At home one walks, a little quicker when called; only children run. */
export const paceOf = (q) => {
  if (q.pace) return q.pace;
  if (q == world.me && world.soft) return 0.0024;
  // A dog trots (1.15) or dashes (2); neither it nor a child goes so fast that one can't follow them.
  const dash = q.dog ? Math.min(q.vif || 1.15, 1.6) : 1;
  if (world.scene.t == "village") return q.dog ? 0.0036 * dash : q.kid ? 0.0042 : 0.0056 * speedOf(q) * (q == world.me ? 1 - world.mist * 0.5 : 1);
  if (world.scene.t != "home") return q.dog ? 0.0024 * dash : 0.0036;
  return q.dog ? 0.0016 * dash : q.kid ? 0.0024 : q.byHand ? 0.0025 : 0.0017;
};
/** Along their path; true when still walking. */
export function follow(q, dt) {
  if (!q.path) return false;
  let d = dt * paceOf(q);
  while (d > 0 && q.path.length) {
    const [a, b] = q.path[0],
      dx = a - q.x,
      dy = b - q.y,
      l = Math.hypot(dx, dy);
    if (l > 0.01) turnTo(q, Math.atan2(dx, dy), dt);
    if (l <= d) {
      q.x = a;
      q.y = b;
      q.path.shift();
      d -= l;
    } else {
      q.x += (dx / l) * d;
      q.y += (dy / l) * d;
      d = 0;
    }
  }
  if (!q.path.length) q.path = null;
  return true;
}
/** Legs, arms and breath. */
export function animate(q, walking, t, k, dt) {
  if (q.bike) return pedal(q, walking, dt);
  const { I, L, A } = q.g.userData;
  // Out of the wardrobe.
  I.visible = true;
  if (walking) {
    // The slower one goes, the smaller and the rarer the steps.
    const v = Math.min(1, paceOf(q) / 0.0036);
    q.gait = (q.gait || 0) + dt * 0.012 * (0.35 + 0.65 * v);
    const s = Math.sin(q.gait) * k * (0.45 + 0.55 * v);
    L[0].rotation.x = s * 0.75;
    L[1].rotation.x = -s * 0.75;
    A[0].rotation.x = -s * 0.7;
    A[1].rotation.x = s * 0.7;
    I.position.y = Math.abs(s) * 0.09;
    // On tiptoe, bent forward.
    I.rotation.set(q == world.me && world.soft ? 0.3 : 0, 0, 0);
  } else if (q.dance > t) {
    const s = Math.sin(t * 0.011) * k;
    L[0].rotation.x = s * 0.35;
    L[1].rotation.x = -s * 0.35;
    A[0].rotation.x = -2.5 + s * 0.5;
    A[1].rotation.x = -2.5 - s * 0.5;
    I.position.y = Math.abs(s) * 0.16;
    I.rotation.set(0, s * 0.5, s * 0.1);
  } else {
    for (const o of [...L, ...A]) o.rotation.x *= 0.8;
    I.position.y = Math.sin(t * 0.002 + q.n.length) * 0.008 * k;
    I.rotation.set(0, 0, 0);
  }
  spread(q);
}

// ───────── The dog ─────────

const basketOf = (h) => {
  const o = h.items.find((i) => i.k == "panier");
  if (!o) return null;
  const c = cellsOf(o),
    n = c.length;
  return { x: c.reduce((s, q) => s + q[0], 0) / n, y: c.reduce((s, q) => s + q[1], 0) / n, r: o.r || 0 };
};
/** A dog comes on stage; asleep in its basket at home, when it has one. */
export function callDog(q, x, y) {
  Object.assign(q, { but: null, mode: "", till: now() + 900, seg: 5, heels: false, pace: 0 });
  enter(q, x, y);
  const bed = world.scene.t == "home" && basketOf(homeHere());
  if (bed) {
    Object.assign(q, { x: bed.x, y: bed.y, lit: bed, mode: "dodo", till: now() + 5000, a: Math.PI / 2 });
    stand(q);
  }
  q.hx = q.x;
}
/** The dog's round: its basket, its bowls, a room or two, someone to greet, and again. */
export function dogLife(q, w, t, k, dt) {
  const { I, L, C, Q } = q.g.userData,
    z = q.mode == "dodo" && !w,
    s = Math.sin(t * (q.vif > 1.5 ? 0.017 : 0.012)) * k,
    e = Math.min(1, dt * 0.01),
    to = (o, p, v) => {
      o[p] += (v - o[p]) * e;
    },
    sits = q.mode == "assis" && !w && !(q.joy > t);
  // Sitting: the back goes down, the chest up, over legs that stay where they are.
  to(I.rotation, "x", sits ? -0.7 : 0);
  to(I.position, "z", sits ? 0.45 : 0);
  if (w) {
    for (const [i, v] of [
      [0, s],
      [3, s],
      [1, -s],
      [2, -s],
    ])
      L[i].rotation.x = v * 0.62;
    to(I.position, "y", Math.abs(s) * 0.05);
    to(C.rotation, "x", 0.05);
    to(C.position, "y", 1.1);
    to(Q.rotation, "x", 0.35);
    Q.rotation.z = Math.sin(t * 0.011) * 0.25 * k;
  } else if (z) {
    L.forEach((l, i) => to(l.rotation, "x", i < 2 ? -1.45 : -1.25));
    to(I.position, "y", -0.02);
    to(C.rotation, "x", 0.42);
    to(C.position, "y", 0.93);
    to(Q.rotation, "x", -0.2);
    to(Q.rotation, "z", 0.5);
    I.scale.y = 0.95 + Math.sin(t * 0.0022) * 0.012 * k;
  } else if (q.joy > t) {
    // Stroked, it looks up and wags; for a treat it jumps and spins.
    const jumps = q.glee == 2;
    L.forEach((l) => to(l.rotation, "x", 0));
    I.position.y = Math.abs(Math.sin(t * (jumps ? 0.012 : 0.006))) * (jumps ? 0.2 : 0.035) * k;
    to(C.rotation, "x", -0.4);
    to(C.position, "y", 1.12);
    C.rotation.z = Math.sin(t * 0.005) * 0.24 * k;
    to(Q.rotation, "x", 0.7);
    Q.rotation.z = Math.sin(t * 0.034) * 0.95 * k;
    if (q.spin > t) q.a += dt * 0.0101 * k;
  } else if (sits) {
    L.forEach((l, i) => to(l.rotation, "x", i < 2 ? 0.7 : -0.8));
    to(I.position, "y", 0);
    to(C.rotation, "x", 0.58);
    to(C.position, "y", 1.1);
    C.rotation.z = Math.sin(t * 0.0009 + q.n.length) * 0.16 * k;
    to(Q.rotation, "x", 1.25);
    Q.rotation.z = Math.sin(t * 0.007) * 0.3 * k;
  } else {
    const f = q.mode == "flaire";
    to(C.rotation, "z", 0);
    L.forEach((l) => to(l.rotation, "x", 0));
    to(I.position, "y", 0);
    to(C.rotation, "x", f ? 0.95 + Math.sin(t * 0.009) * 0.08 * k : -0.12);
    to(C.position, "y", f ? 0.72 : 1.1);
    to(Q.rotation, "x", 0.25);
    Q.rotation.z = Math.sin(t * (f ? 0.012 : 0.021)) * (f ? 0.25 : 0.55) * k;
  }
  if (z && world.scene.t == "home" && q.lit) turnTo(q, Math.PI / 2 - (q.lit.r * Math.PI) / 2, dt * 0.6);
  if (w || q.tag > t || q.heels || q.play > t) return;
  if (q.mind) return q.mind(q, t);
  if (q.but) {
    const b = q.but;
    q.but = null;
    if (b == "lit" && q.lit && Math.hypot(q.x - q.lit.x, q.y - q.lit.y) < 2.3) {
      q.path = [[q.lit.x, q.lit.y]];
      q.mode = "dodo";
      q.till = t + 8000;
      return;
    }
    q.mode = b == "lit" ? "" : b;
    q.till = t + (b == "flaire" ? 2300 : 1700);
    // Then it sits for a while, more often than not.
    if (Math.random() < 0.75) q.pause = 4500 + Math.random() * 7500;
    if (b == "salut") say(q, "❤️", 1700);
    return;
  }
  if (t < (q.till || 0) || still || world.edit) return;
  if (q.pause) {
    q.mode = "assis";
    q.till = t + q.pause;
    q.pause = 0;
    return;
  }
  const n = (q.seg = (q.seg + 1) % 6),
    r = () => Math.random();
  q.mode = "";
  q.vif = 1.15;
  if (world.scene.t == "band") {
    q.but = n % 3 ? "flaire" : "salut";
    q.vif = n % 2 ? 2 : 1.15;
    return walk(q, clamp(Math.round(q.hx + r() * 9 - 4.5), 1, world.stage.w - 2), r() < 0.5 ? 9 : 10);
  }
  if (world.scene.t == "village") {
    const [a, b] = world.lots[q.home];
    q.vif = n % 2 ? 2 : 1.2;
    q.but = n % 3 ? "flaire" : "";
    for (let i = 0; i < 20; i++) {
      const x = a + 1 + ((r() * 10) | 0),
        y = b + 1 + ((r() * 10) | 0);
      if (free(x, y) && Math.hypot(x - q.x, y - q.y) > 3) return walk(q, x, y);
    }
    return;
  }
  // In the Agora, for New Year's Eve: from one to the next.
  if (world.scene.t == "agora") {
    q.but = n % 3 ? "flaire" : "salut";
    return walk(q, ...somewhere());
  }
  const h = homeHere(),
    g = h.items.find((o) => o.k == "gamelle"),
    hum = pick(world.cast.filter((a) => !a.dog));
  if (n == 0 && (q.lit = basketOf(h))) {
    q.but = "lit";
    return walk(q, Math.round(q.lit.x), Math.round(q.lit.y + 1));
  }
  if (n == 1 && g) {
    q.but = "flaire";
    return walk(q, g.x, g.y + 1);
  }
  if (n == 3 && hum) {
    q.but = "salut";
    q.vif = 1.8;
    return walk(q, Math.round(hum.x), Math.round(hum.y));
  }
  q.but = "flaire";
  walk(q, ...somewhere());
}
