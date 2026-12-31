import { isLed } from "./live";
import { sizeOf } from "../domain/house";
import { besideSeat } from "../domain/square";
import { besideChair, facing } from "../domain/rooms";
import { now, pick, still } from "./bricks";
import { PIECES } from "./furniture";
import { enter, reached, somewhere, spread, turnTo, walk } from "./actors";
import { goOn } from "./antics";
import { homeHere } from "./stairs";
import { world } from "./state";

/**
 * Life at home. Nobody runs about: one goes to the sofa, to the stove, to the shelves, stays there a while, and goes
 * on. The children play a while, and stop to look around. In the Agora, those who are busy in a corner of the club do the same in theirs. Mine does the same once I have left it alone for a moment, and obeys as soon as I am back.
 */

/** How one busies oneself with each piece: the pose, how high its seat is, what may be said. */
const BUSY = {
  canape: { pose: "sit", seat: 0.42 },
  fauteuil: { pose: "sit", seat: 0.42 },
  pouf: { pose: "sit", seat: 0.4 },
  trone: { pose: "sit", seat: 0.56 },
  fourneau: { pose: "hands" },
  ilot: { pose: "hands" },
  manger: { pose: "hands" },
  lavabo: { pose: "hands" },
  machine: { pose: "hands" },
  bureau: { pose: "hands" },
  piano: { pose: "hands" },
  borne: { pose: "hands" },
  chem: { pose: "warm" },
  biblio: { pose: "read" },
  recettes: { pose: "read" },
  ardoise: { pose: "look" },
  tableau: { pose: "look" },
  liege: { pose: "look" },
  frigo: { pose: "hands" },
  ...Object.fromEntries("cafegrains cafedosettes cafefiltre cafeitalienne percolateur bouilloire grillepain microondes robotpatissier lavevaisselle sechelinge".split(" ").map((k) => [k, { pose: "hands" }])),
  tv: { pose: "look" },
  aqua: { pose: "look" },
  plante: { pose: "hands" },
  sapin: { pose: "look" },
  chat: { pose: "hands" },
  cage: { pose: "look" },
  maquette: { pose: "look" },
  telescope: { pose: "look" },
  juke: { pose: "hands" },
  train: { pose: "look" },
  // In the Agora.
  ecran: { pose: "look" },
  presentoir: { pose: "read" },
  outils: { pose: "hands" },
  comptoir: { pose: "hands" },
  duel: { pose: "hands" },
  panneau: { pose: "look" },
  grand: { pose: "look" },
  cadeaux: { pose: "look" },
};

/** What there is to do: all that is at home, or what is in one's corner of the Agora. */
const around = (q) => {
  const { t } = world.scene;
  if (t == "home") return homeHere().items;
  if (t == "village") return world.stage.seats;
  if (t == "salle") return world.stage.items;
  return t == "agora" && q.corner ? world.stage.items.filter((o) => o.z == q.corner) : [];
};
const samePiece = (a, b) => a.k == b.k && a.x == b.x && a.y == b.y && a.r == b.r;

/** From a piece's own plan, its centre being 0,0, to the room's. */
const turned = ([u, v], r = 0) => [[u, v], [-v, u], [-u, -v], [v, -u]][r % 4];
/** The places where one can busy oneself with it: the cell one stands on, which way one looks, the seat if any. */
function placesAt(o, how = BUSY[o.k]) {
  if (o.k == "siege") return besideChair(o).filter(reached).map((cell) => ({ o, how: { pose: "sit", seat: o.seat, stay: true, lines: ORDERS[world.scene.i] }, cell, a: facing(o), seat: [o.x, o.y] }));
  const f = PIECES[o.k];
  if (!how) return [];
  const [w, d] = sizeOf(o),
    cx = o.x + w / 2,
    cy = o.y + d / 2,
    faces = (-(o.r || 0) * Math.PI) / 2,
    out = [];
  // Before the piece; and by its sides, when that will do (`sides`). `at`: a seat of its own, wherever one comes from.
  const across = Array.from({ length: f.w }, (_, i) => i + 0.5 - f.w / 2);
  for (const u of how.at ?? across) {
    const [sx, sy] = turned([u, how.v ?? 0.04], o.r),
      seat = how.seat ? [cx + sx - 0.5, cy + sy - 0.5] : null,
      side = Math.sign(u) * (f.w / 2 + 0.5),
      from = [...(how.at ? across : [u]).map((c) => [c, f.d / 2 + 0.5]), ...(how.sides ? [1, 0, -1].map((v) => [side, v]) : [])];
    for (const c of from) {
      const [fx, fy] = turned(c, o.r),
        cell = [Math.floor(cx + fx), Math.floor(cy + fy)];
      if (reached(cell)) out.push({ o, how, cell, a: seat ? faces + (how.turn ?? 0) : faces + Math.PI, seat });
    }
  }
  return out;
}
const taken = (q, p) =>
  world.cast.some((z) => z != q && z.job && ((z.job.cell[0] == p.cell[0] && z.job.cell[1] == p.cell[1]) || (p.seat && z.job.on && Math.hypot(z.x - p.seat[0], z.y - p.seat[1]) < 0.6)));

function begin(q, p) {
  walk(q, ...p.cell);
  // Already on that cell, but at its edge: the last step all the same, or they would give up.
  const off = Math.hypot(p.cell[0] - q.x, p.cell[1] - q.y);
  if (!q.path && off > 0.05 && off < 1) q.path = [[...p.cell]];
  q.job = { ...p, on: false };
}
/** Goes and busies oneself with this piece, in some way of its own or not (engine/antics.js); false when there is nothing to do there, or no way to it. */
export function busyWith(q, o, how) {
  const free = placesAt(o, how).filter((p) => !taken(q, p));
  if (!free.length) return false;
  const far = (p) => Math.hypot(p.cell[0] - q.x, p.cell[1] - q.y);
  begin(q, free.sort((a, b) => far(a) - far(b))[0]);
  return true;
}
const ORDERS = {
  the: ["Un thé à la menthe, s'il vous plaît.", "On est bien, là.", "Encore une petite part de gâteau ?", "Je lis juste la fin du chapitre."],
  parc: ["Il fait bon, ici.", "J'écoute la fontaine.", "Cinq minutes, pas plus.", "Je regarde passer les gens."],
  bar: ["Une grenadine !", "Qui fait une partie ?", "À la vôtre !", "C'est ma tournée. Enfin, la prochaine."],
};
/** Sits down at a table of the square (domain/square.ts) on a bench of the park (domain/park.ts) or by the straw hut (domain/garden.ts), at once if `there`; false when someone has that place. */
export function takeSeat(q, s, there) {
  const bench = s.k != "terrasse",
    seat = bench ? (s.seat ?? [s.x, s.y]) : [s.tx - 0.5 + s.side * 0.62, s.ty - 0.5],
    how = { pose: "sit", seat: 0.56, stay: true, lines: s.lines ?? ORDERS[s.z ?? "parc"] };
  const free = (bench ? [s.to] : besideSeat(s))
    .filter(reached)
    .map((cell) => ({ o: s, how, cell, a: bench ? s.a : (-s.side * Math.PI) / 2, seat }))
    .filter(() => !world.cast.some((z) => z != q && ((z.job?.o.k == s.k && samePiece(z.job.o, s)) || (z.job?.on && Math.hypot(z.x - seat[0], z.y - seat[1]) < 0.6))));
  if (!free.length) return false;
  const far = (p) => Math.hypot(p.cell[0] - q.x, p.cell[1] - q.y);
  const p = free.sort((a, b) => far(a) - far(b))[0];
  if (!there) begin(q, p);
  else Object.assign(q, { x: seat[0], y: seat[1], a: p.a, path: null, up: how.seat - (q.kid ? 0.29 : 0.42), job: { ...p, on: true, until: Infinity, again: now() + Math.random() * 20_000 } });
  return true;
}
/** Gets up at once: where the piece was may not be there any more. */
export function getUp(q) {
  if (q.job?.on && q.job.seat) [q.x, q.y] = q.job.cell;
  q.job = null;
  q.up = 0;
}
/** After the scenery was drawn again: who sits on something that has moved gets up. */
export function settleDown() {
  for (const q of world.cast) if (q.job && !isLed(q) && (world.edit || q.job.o.k != "ponton") && (world.edit || !around(q).some((o) => samePiece(o, q.job.o)))) getUp(q);
}

/** What next: somewhere near rather than at the other end, never twice the same. */
function next(q) {
  const dice = Math.random();
  if (q.kid && dice < 0.35) return walk(q, ...somewhere());
  const mate = pick(world.cast.filter((z) => z != q && !z.dog && !z.path && !isLed(z) && (world.scene.t == "home" || z.corner == q.corner)));
  if (mate && dice < 0.16) {
    const by = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [Math.round(mate.x) + x, Math.round(mate.y) + y]).filter(reached);
    if (by.length) {
      const cell = pick(by);
      walk(q, ...cell);
      q.job = { o: { k: "" }, how: { pose: "look" }, cell, mate, on: false, a: 0 };
      return;
    }
  }
  const all = around(q)
    .filter((o) => !q.was || !samePiece(o, q.was))
    .flatMap((o) => placesAt(o))
    .filter((p) => !taken(q, p))
    .map((p) => ({ p, n: (p.how.seat ? 2.2 : 1) / (1 + Math.hypot(p.cell[0] - q.x, p.cell[1] - q.y) / 5) }));
  if (!all.length) return world.scene.t == "home" ? walk(q, ...somewhere()) : null;
  let r = Math.random() * all.reduce((s, x) => s + x.n, 0);
  begin(q, (all.find((x) => (r -= x.n) <= 0) ?? all[0]).p);
}

/** Comes on stage already busy in their corner of the Agora; `from`: walks there from the door. */
export function settleIn(q, middle, from) {
  const free = around(q).flatMap((o) => placesAt(o)).filter((p) => !taken(q, p));
  // Seats first: one is there to stay.
  const p = pick(free.filter((f) => f.seat)) ?? pick(free);
  enter(q, ...(from ?? p?.cell ?? middle));
  if (p) begin(q, p);
  else if (from) walk(q, ...middle);
}

/** One moment of someone at home, in their corner of the Agora, or at a table of the square. `alone`: they decide for themselves. */
export function liveAtHome(q, walking, t, dt, alone) {
  const j = q.job;
  if (j?.on) {
    const k = Math.min(1, dt * 0.007);
    if (j.seat) {
      q.x += (j.seat[0] - q.x) * k;
      q.y += (j.seat[1] - q.y) * k;
      q.up = (q.up || 0) + (j.how.seat - (q.kid ? 0.29 : 0.42) - (q.up || 0)) * k;
    }
    turnTo(q, j.mate ? Math.atan2(j.mate.x - q.x, j.mate.y - q.y) : j.a, dt * 0.6);
    goOn(q, j, t);
    if (t > j.until && (alone || j.mate)) {
      q.was = j.o;
      const { seat, cell } = j;
      q.job = null;
      if (seat) q.path = [[...cell]];
      q.rest = t + 900 + Math.random() * 3200;
    }
    return;
  }
  if (q.up) q.up = Math.abs(q.up) < 0.01 ? 0 : q.up * (1 - Math.min(1, dt * 0.009));
  // Arrived somewhere with nothing to do there: one stops for a while all the same.
  if (walking) return void (j || (q.rest = t + (q.kid ? 4000 : 2500) + Math.random() * 6000));
  if (j) {
    if (Math.hypot(q.x - j.cell[0], q.y - j.cell[1]) > 0.7) {
      q.job = null;
      return;
    }
    j.on = true;
    j.until = j.how.stay ? Infinity : t + (j.mate ? 3500 : j.seat ? 14000 : 7000) * (0.7 + Math.random() * 0.7) * (q.kid ? 0.8 : world.scene.t == "agora" || world.scene.t == "salle" ? 3 : 1);
    return;
  }
  if (still || !alone || world.edit) return;
  q.rest ??= t + 1200 + Math.random() * 4000;
  if (t > q.rest) {
    q.rest = t + 1500;
    next(q);
  }
}

/** Arms and legs of who is busy, over a breath's stillness. */
export function pose(q, t, dt, k) {
  const { I, L, A } = q.g.userData,
    how = q.job.how.pose,
    e = Math.min(1, dt * 0.01),
    to = (o, v) => {
      o.rotation.x += (v - o.rotation.x) * e;
    },
    lies = { lie: [-1.46, 0], bath: [-0.32, 0], bend: [0.62, 0], curl: [0, 1.42] }[how] ?? [0, 0],
    s = Math.sin(t * 0.006 + q.n.length) * k,
    s2 = Math.sin(t * 0.013) * k;
  I.visible = how != "hide";
  for (const [i, l] of L.entries()) to(l, { sit: -1.5, orgue: -1.35, peche: -1.3, prise: -1.3, bath: -1.3, curl: -1.1, bend: -0.62, hang: -0.35 + s * 0.3 * (i ? 1 : -1), climb: -0.5 + s2 * 0.5 * (i ? 1 : -1), walk: s2 * 0.55 * (i ? 1 : -1) }[how] ?? 0);
  const arms = { sit: [-0.75, -0.75], orgue: [-1.25, -1.25], peche: [-0.95 - (q.lift ?? 0) * 0.8, -1.1 - (q.lift ?? 0) * 0.8], prise: [-1.5, -1.7], hands: [-1.05 + s * 0.22, -1.05 - s * 0.22], warm: [-1.35, -1.35], read: [-1.25, -1.1], look: [0.1, 0.1], lie: [-0.25, -0.25], bath: [-0.7, -0.7], curl: [-1.2, -1.2], jump: [-2.6, -2.6], hang: [-3, -3], climb: [-2.3 + s2 * 0.5, -2.3 - s2 * 0.5], walk: [s2 * 0.5, -s2 * 0.5], bend: [-0.9 + s * 0.2, -0.9 - s * 0.2], shower: [-2.4 + s * 0.35, -2.4 - s * 0.35], dance: [-2.5 + s * 0.5, -2.5 - s * 0.5] }[how] ?? [0.1, 0.1];
  A.forEach((a, i) => to(a, arms[i]));
  spread(q);
  I.position.y = how == "jump" ? Math.abs(Math.sin(t * 0.0062)) * 0.62 * k : how == "dance" ? Math.abs(s) * 0.16 : Math.sin(t * 0.002 + q.n.length) * 0.008 * k;
  I.rotation.x += (lies[0] - I.rotation.x) * e;
  I.rotation.y = how == "dance" || how == "shower" ? s * 0.4 : 0;
  I.rotation.z += (lies[1] - I.rotation.z) * e;
}
/** I have been left alone for a moment. */
let handled = 0;
export const obey = () => {
  handled = now();
  // Whatever I was going to do there, I do something else.
  if (world.me) world.me.there = null;
};
export const leftAlone = (t) => t - handled > 12_000;
