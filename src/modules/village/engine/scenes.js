import { weld } from "./weld";
import { heightOf } from "../domain/heights";
import { floorAt, floorColor, wallAt } from "../domain/paint";
import { PLANTS } from "../domain/plants";
import * as T from "three";
import {
  FLOORS,
  FRAMES,
  INSIDE_COLORS,
  OUTSIDE,
  ROOM,
  cellsOf,
  deckAt,
  doorRoom,
  doorstep,
  entryOf,
  houseCells,
  innerLines,
  lineKey,
  onFloor,
  passage,
  risen,
  roomAt,
  sidesOf,
  sizeOf,
  spanOf,
  walling,
  yardCellsOf,
} from "../domain/house";
import { NOTE_COLORS, stopsOne } from "../domain/catalog";
import { chestSpot } from "../domain/chests";
import { letterboxOf, slabsOf } from "../domain/path";
import { roomSpots } from "../domain/edit";
import { gateOf, lotOf, PLOT, WAYS } from "../domain/lots";
import { glade, gladeBlocks, gladesOf } from "./glades";
import { onSouthRoad } from "../domain/south";
import { barred, farTower, farWoods, veil } from "./aura";
import { farTown } from "./horizon";
import { southFields } from "./southroad";
import { threshold } from "./easttower";
import { HILL, PLACES, WILD, inWild, treeCells, wildBlocks } from "../domain/wild";
import { AT_GATE, EDGE, GATE, HILLS, inForest, onEdge } from "../domain/woods";
import { SITES, opensTo } from "../domain/sites";
import { Batch, base, pick, rand, shade } from "./bricks";
import { PIECES, colorOf, pieceModel } from "./furniture";
import { chestModel } from "./gifts";
import { STREET_CELLS, dressBand, dressStreets } from "./festive";
import { ST, buildHouse, footprint, houseModel, rects } from "./houses";
import { lampPost, leafyTree, pine, pumpkin } from "./nature";
import { villager } from "./people";
import { HALL, MID, within } from "../domain/hall";
import { agoraTree, drop, greatHall, greens, hallFloor, prepareHall, WALLS } from "./greathall";
import { wings } from "./portals";
import { wayOut } from "./exit";
import { air, airKey, glassOf, nightOf, windowSky } from "./sun";
import { wildGround } from "./wild";
import { woodsEdge } from "./woods";
import { catIsOut } from "./wonders";
import { GARDEN_PIECES, buildGardenPiece } from "./yard";
import { anticsOf } from "./antics";
import { abed, deName, nameOf, online, personOf, together, world } from "./state";

/** Everyone who lives there, for the label over the roof. */
const family = (h) => together([...h.names, ...h.kids.filter((k) => k.named).map((k) => k.n)]);
const awake = (h) => h.who.some(online);
const gate = (i) => world.gates[i];
const isMine = (i) => i === mine();
/** « Chez nous » or « chez moi ». */
const ours = (h) => (h.who.length + h.kids.length > 1 ? "nous" : "moi");

/*
 * What the scenery is made of is kept from one drawing to the next: moving a bench only makes the garden path again.
 * A key says everything the model depends on.
 */
const kept = new Map();
let used = new Set();
const keep = (make, ...on) => {
  const key = JSON.stringify([airKey(), ...on]);
  let g = kept.get(key);
  if (!g) {
    g = make();
    g.userData.kept = true;
    g.userData.from = world.scene.t;
    kept.set(key, g);
  }
  used.add(key);
  g.scale.y = 1;
  return g;
};
/**
 * Once the stage is set: gives back what isn't on it any more. The houses and the gardens of the village wait for whoever
 * went inside: one always comes back, and they are what takes longest to make. `all`: them too.
 */
export function prune(discard, all = false) {
  for (const [key, g] of kept)
    if (!used.has(key) && (all || world.scene.t == "village" || g.userData.from != "village")) {
      discard(g);
      kept.delete(key);
    }
  used = new Set();
}

/* ---- chemins ---- */
export const bfs = (s, g, ok, near) => {
  const K = (a) => a[0] + "," + a[1],
    fr = { [K(s)]: null },
    Q = [s];
  let best = s;
  const ds = (b) => Math.abs(b[0] - g[0]) + Math.abs(b[1] - g[1]);
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i];
    if (ds(a) < ds(best)) best = a;
    if (!ds(a)) break;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const n = [a[0] + dx, a[1] + dy];
      if (K(n) in fr || !ok(n, a)) continue;
      fr[K(n)] = a;
      Q.push(n);
    }
  }
  if (!near && ds(best)) return [];
  const o = [];
  for (let a = best; a && K(a) != K(s); a = fr[K(a)]) o.unshift(a);
  return o;
};

/* ---- la ville ---- */
export const mine = () => world.homes.findIndex((h) => h.who.includes(world.me.id));

function buildAgora(b, m) {
  const v = "#fff4e2";
  b.cyl(0, 0, 0, 5.9, 5.95, 0.07, m.rd, "pv", 48)
    .cyl(0, 0, 0.05, 5.3, 5.4, 0.16, "#d9d0c2", "st", 48)
    .cyl(0, 0, 0.2, 5, 5.1, 0.16, "#e6ded0", "st", 48)
    .cyl(0, 0, 0.35, 4.7, 4.8, 0.14, "#efe8da", "m", 48)
    .cyl(0, 0, 0.45, 4, 4, 2.6, v, "pl", 48);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2,
      cx = Math.cos(a),
      cy = Math.sin(a);
    b.at(cx * 4.45, cy * 4.45, 0.47, 0, 1, () =>
      b.cyl(0, 0, 0, 0.19, 0.2, 0.12, v).cyl(0, 0, 0.1, 0.125, 0.155, 2.25, v, "m", 14).cyl(0, 0, 2.33, 0.21, 0.14, 0.16, v),
    );
    const t = a + Math.PI / 16;
    b.at(Math.cos(t) * 4.0, Math.sin(t) * 4.0, 0.45, ((t - Math.PI / 2) * 2) / Math.PI, 1, () => {
      const door = Math.abs(t - Math.PI / 2) < 0.3;
      b.box(-0.5, -0.03, 0.12, 1, 0.08, 2.12, door ? "#7a4a2c" : "#e0d2ba", "m", 0.02);
      if (m.lit || door) b.pane(-0.42, 0.06, 0.18, 0.84, 1.98);
      else b.pane(-0.42, 0.06, 0.18, 0.84, 1.98, "gl", "#8fb8d4");
      b.box(-0.02, 0.05, 0.18, 0.04, 0.05, 1.98, door ? "#7a4a2c" : "#e0d2ba", "m", 0).box(
        -0.42,
        0.05,
        1.3,
        0.84,
        0.05,
        0.04,
        door ? "#7a4a2c" : "#e0d2ba",
        "m",
        0,
      );
      if (!door && i % 2 == 0) b.box(-0.22, 0.42, 0.95, 0.44, 0.03, 1.2, ["#ff7a29", "#c04dff", "#ffcc29", "#ff3ec9"][(i / 2) % 4], "pl", 0.01);
      if (m.lit) b.pool(-1.2, 0.6, 0.0, 2.4, 3, "#a8622a");
    });
  }
  b.cyl(0, 0, 2.98, 4.75, 4.65, 0.3, v, "m", 48)
    .cyl(0, 0, 3.26, 4.55, 4.75, 0.12, m.snow ? "#ffffff" : "#e6dcc8", m.snow ? "sn" : "m", 48)
    .cyl(0, 0, 3.36, 3.3, 3.4, 0.42, v, "pl", 48)
    .cap(0, 0, 3.76, 3.2, glassOf(m), 0.5, 0, "dm");
  for (let i = 0; i < 8; i++)
    b.mat(
      new T.Matrix4().compose(
        new T.Vector3(0, 3.76, 0),
        new T.Quaternion().setFromEuler(new T.Euler(0, (i * Math.PI) / 8, 0)),
        new T.Vector3(1, 1, 1),
      ),
      () => b.tor(0, 0, 0, 3.22, 0.045, v, 0, "m", Math.PI),
    );
  b.tor(0, 0, 3.8, 3.24, 0.07, v)
    .cyl(0, 0, 6.9, 0.42, 0.5, 0.35, v, "m", 16)
    .cyl(0, 0, 7.22, 0, 0.46, 0.5, "#d9a93a", "me", 16)
    .cyl(0, 0, 7.6, 0.02, 0.02, 0.9, "#d9a93a", "me", 6)
    .poly(
      [
        [0, 0, 8.45],
        [0.75, 0, 8.3],
        [0, 0, 8.1],
      ],
      "#39ffb0",
    );
  if (m.lit) b.halo(0, 0, 4.8, 7, "#5a4a30").halo(0, 4.2, 1.5, 4, "#8a5420");
  if (m.dec)
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * 6.283;
      b.bulb(
        Math.cos(a) * 4.8,
        Math.sin(a) * 4.8,
        2.92 - Math.abs(Math.sin(a * 8)) * 0.2,
        i,
        0.065,
        m.dec == "hall" ? (i % 2 ? "#ff8a2a" : "#a85be0") : 0,
      );
    }
  if (m.ny) {
    b.sph(0, 0, 5.4, 0.75, "#aeb6cc", "me");
    b.halo(0, 0, 5.4, 5, "#6a6aa8");
  }
}

const soil = (b, x, y, c) => {
  const g = base("sol", () => {
    const p = new T.PlaneGeometry(264, 264, 88, 88);
    p.rotateX(-Math.PI / 2);
    const u = p.attributes.uv.array;
    for (let i = 0; i < u.length; i++) u[i] *= 264;
    return p;
  });
  b.geo(g, new T.Matrix4().makeTranslation(x, 0, y), c, "gr");
};

export const grounds = {};

/** The corners of the square around the Agora. */
const SQUARE = [
  [13, 13],
  [28, 13],
  [13, 28],
  [28, 28],
];

function groundOf(k) {
  if (grounds[k]) return grounds[k];
  const m = air(),
    b = new Batch();
  world.seed = 11;
  soil(b, 21, 21, m.g);
  const far = Math.max(102, world.bounds.y1 + 60);
  for (const a of WAYS) for (let q = -9; q < far; q += 3) b.box(a - 0.08, q, -0.2, 2.16, 3, 0.24, m.rd, "pv", 0);
  // To the west, the roads stop at the forest.
  for (const a of world.roads) for (let q = -30; q < 102; q += 3) b.box(q, a - 0.08, -0.2, 3, 2.16, 0.241, m.rd, "pv", 0);
  const near = (x, y, d) => world.ground.some(([a, c]) => x > a - d && x < a + PLOT + d && y > c - d && y < c + PLOT + d);
  const pond = [
    [-17, 41],
    [-36, 42],
  ].find(([x, y]) => !near(x, y, 8)) ?? [-40, 60];
  const LT0 = (x, y) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.box(x + i * 4, y + j * 4, -0.1, 4, 4, 0.18, m.lot, "gr", 0);
  };
  world.ground.forEach(([x, y]) => LT0(x, y));
  LT0(13, 13);
  for (const g of gladesOf(world.ground)) glade(b, g, m);
  for (let i = 0; i < (coarse || world.width <= 640 ? 150 : 270); i++) {
    const x = -40 + rand() * 122,
      y = -40 + rand() * 122,
      v = (x > -7 && x < 49 && y > -7 && y < 49) || near(x, y, 1.6),
      ro = WAYS.some((a) => Math.abs(x - a - 1) < 2.6) || world.roads.some((a) => Math.abs(y - a - 1) < 2.6);
    // Nothing tall between the camera and the houses, nor on the pond.
    if (v || ro || inForest(x - 2, y) || (x < EDGE.x1 && y > EDGE.y0 - 2 && y < EDGE.y1 + 6) || (y < WILD.y1 && x > WILD.x0 - 1 && x < WILD.x1 + 1) || near(x - 5, y, 1) || near(x, y - 5, 1) || Math.hypot(x - pond[0], y - pond[1]) < 9) continue;
    // To the south, along the two roads, others are planted (southroad.js).
    if (y > world.bounds.y1 && y < world.bounds.y1 + 66 && x > -8 && x < 50) continue;
    const s = 0.9 + rand() * 1.1;
    if (m.snow || rand() < 0.45)
      pine(b, x, y, s, m.snow, 0, ["#2c6b4a", "#357553", "#2a5f56"][i % 3])
    else leafyTree(
          b,
          x,
          y,
          s * 1.05,
          m.dec ? ["#e8863c", "#d25a3a", "#e8b23c"][i % 3] : ["#5fb757", "#7cc862", "#4fa65a"][i % 3],
          m.dec ? 0 : i % 3 == 0 && ["#f0503c", "#ffb52e", "#ff8fb0"][((i % 9) / 3) | 0],
        );
  }
  if (!m.snow && !m.dec)
    for (let i = 0; i < 260; i++) {
      const x = -10 + rand() * 62,
        y = -10 + rand() * 62;
      if (
        ((x < -6 || x > 48) && y > 12 && y < 30) ||
        WAYS.some((a) => (x > a - 0.4 && x < a + 2.4) || (y > a - 0.4 && y < a + 2.4)) ||
        (x > -5 && x < 47 && y > -5 && y < 47 && !(x > 13 && x < 29 && y > 13 && y < 29 && Math.hypot(x - 21, y - 21) > 5.3))
      )
        continue;
      const c = ["#ff6f7d", "#ffd23f", "#ffffff", "#b98bf0", "#ff9a4d"][i % 5];
      b.cyl(x, y, 0, 0.02, 0.02, 0.22, "#4f9a4a", "m", 4);
      for (let k = 0; k < 4; k++) b.sph(x + Math.cos(k * 1.57) * 0.07, y + Math.sin(k * 1.57) * 0.07, 0.24, 0.085, c, "m", 1, 1, 0.6, 5);
      b.sph(x, y, 0.27, 0.05, "#ffc93c", "m", 1, 1, 1, 5);
    }
  for (const [x, y, q] of [
    ...HILLS,
    [-24, -94, 38],
    [34, -100, 42],
    [84, -30, 34],
  ])
    b.sph(x, y, -6, q, shade(m.g, 0.93), "m", 1, 1, 0.42, 20);
  b.at(...pond, 0, 0, 1, () =>
    b.cyl(0, 0, -0.1, 7.4, 7.6, 0.16, shade(m.g, 1.06), "m", 40).cyl(0, 0, -0.05, 6.6, 6.6, 0.13, m.snow ? "#b8dcf0" : "#4f9fc4", "gl", 40),
  );
  for (const [x, y] of [
    [10.4, 5],
    [13.6, 19],
    [10.4, 36],
    [28.4, 5],
    [31.6, 21],
    [28.4, 36],
    [4, 10.4],
    [18, 13.4],
    [37, 10.4],
    [4, 28.4],
    [37, 28.4],
    [5, 13.6],
    [36, 31.6],
    [54.4, 31.6],
    [-9.6, 31.6],
    [-7.6, 13.6],
    [48.6, 10.4],
  ])
    if (!near(x, y, 0)) lampPost(b, x, y, m.lit);
  b.at(21, 21, 0.06, 0, 1, () => buildAgora(b, m));
  // The walk from the road to its door,.
  for (const y of [27.1, 28.1]) for (const x of [20.15, 21.15]) b.box(x, y, 0.05, 0.8, 0.8, 0.06, m.snow ? "#c3c7d6" : "#cfc4ae", "st", 0.05);
  if (m.dec)
    dressStreets(
      b,
      m.dec,
      world.roads.filter((y) => y < 30),
      (x, y) => !near(x, y, 0),
    );
  if (m.dec == "hall") for (let i = 0; i < 5; i++) pumpkin(b, 16.2 + (i % 3) * 0.7, 25.2 + (i > 1) * 0.7, 1 + (i % 2) * 0.5);
  b.at(25.7, 25.7, 0.07, 0, 1, () =>
    b
      .cyl(0, 0, 0, 0.95, 1, 0.32, "#d9d0c2", "st", 24)
      .cyl(0, 0, 0.2, 0.82, 0.82, 0.13, m.snow ? "#cfe8f6" : "#5fb4d8", "gl", 24)
      .cyl(0, 0, 0.2, 0.1, 0.16, 0.75, "#d9d0c2")
      .cyl(0, 0, 0.9, 0.42, 0.12, 0.14, "#d9d0c2"),
  );
  const G = new T.Group();
  // Apart, so that one isn't drawn while only the other is seen.
  G.add(b.group(), southFields(m), wildGround(m), woodsEdge(m, (x, y) => !near(x, y, 2.4) && Math.hypot(x - pond[0], y - pond[1]) > 9.5));
  G.traverse((o) => {
    if (o.geometry) {
      o.geometry.computeBoundingSphere();
      o.geometry.computeBoundingBox();
      for (const a of Object.values(o.geometry.attributes))
        a.onUpload(function () {
          this.array = null;
        });
    }
  });
  return (grounds[k] = G);
}

/** The trees of the square, apart from its ground: they can be shaken. The last one is the tall one, by the door. */
const squareTrees = (m) => [...SQUARE.map(([x, y]) => [x + 0.5, y + 0.5, 1.05]), ...(m.dec == "hall" ? [] : [[16.5, 25.6, m.snow ? 1.75 : 1.6]])];
function squareTree(n, m, s) {
  const b = new Batch();
  world.seed = n * 17 + 3;
  if (m.snow) pine(b, 0, 0, s, m.snow, n == 4 && m.dec == "noel", n == 4 ? undefined : "#3f7a55");
  else leafyTree(b, 0, 0, s, m.leaf);
  return b.group();
}

/** A plot I may choose: four stakes, a string of pennants, a sign by the gate, and something that shimmers already. */
function barePlot(i, m) {
  const { x: ox, y: oy } = lotOf(i),
    b = new Batch(),
    g = gateOf(lotOf(i)),
    E = PLOT - 0.6,
    stakes = [
      [0.6, 0.6],
      [E, 0.6],
      [E, E],
      [0.6, E],
    ],
    top = g[1] == 0,
    flags = ["#ff7a6b", "#ffd25a", "#5fc48f", "#6aa8ff"];
  world.seed = i * 37 + 5;
  for (const [x, y] of stakes) b.cyl(x, y, 0, 0.07, 0.09, 1.15, "#a8794a", "m", 8).sph(x, y, 1.18, 0.1, "#fff3d6", "m", 1, 1, 1, 8);
  const string = (p, q) => {
    const n = Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.62);
    for (let k = 1; k < n; k++) {
      const u = k / n,
        [x, y] = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u],
        z = 1.08 - Math.sin(u * Math.PI) * 0.3,
        w = 0.17,
        along = Math.abs(p[1] - q[1]) < 0.01;
      const f = [along ? [x - w, y, z] : [x, y - w, z], along ? [x + w, y, z] : [x, y + w, z], [x, y, z - 0.34]];
      b.poly(f, flags[(k + i) % 4]);
    }
  };
  // Open where the gate will be.
  stakes.forEach((p, k) => {
    const q = stakes[(k + 1) % 4],
      isGate = p[1] == q[1] && (top ? p[1] < 1 : p[1] > 1);
    if (!isGate) return string(p, q);
    const [l, r] = p[0] < q[0] ? [p, q] : [q, p],
      [u, v] = [
        [g[0] - 0.3, p[1]],
        [g[0] + 2.3, p[1]],
      ];
    for (const [x, y] of [u, v]) b.cyl(x, y, 0, 0.07, 0.09, 1.15, "#a8794a", "m", 8);
    string(l, u);
    string(v, r);
  });
  // The sign: a small house drawn on a board.
  const [sx, sy] = [g[0] - 1.6, top ? 1.7 : PLOT - 1.7];
  b.at(sx, sy, 0, 0, 1, () => {
    b.cyl(-0.42, 0, 0, 0.05, 0.06, 1.3, "#8a6244").cyl(0.42, 0, 0, 0.05, 0.06, 1.3, "#8a6244").box(-0.72, -0.05, 0.72, 1.44, 0.12, 0.92, "#c99a5f", "wv", 0.03);
    b.box(-0.24, 0.07, 0.84, 0.48, 0.03, 0.34, "#fff6e2", "m", 0).poly([[-0.34, 0.09, 1.18], [0.34, 0.09, 1.18], [0, 0.09, 1.5]], "#d2524a").box(-0.06, 0.1, 0.84, 0.12, 0.02, 0.2, "#8a6244", "m", 0);
  });
  if (m.snow) b.box(sx - 0.74, sy - 0.08, 1.63, 1.48, 0.2, 0.07, "#ffffff", "sn");
  for (let k = 0; k < 26; k++) {
    const a = k * 2.4,
      r = 0.6 + (k % 7) * 0.62;
    b.sph(PLOT / 2 + Math.cos(a) * r, PLOT / 2 + Math.sin(a) * r, 0.35 + ((k * 5) % 9) * 0.24, 0.06 + (k % 3) * 0.02, ["#ffe27a", "#ffffff", "#8ff5da"][k % 3], k % 2 ? "tw" : "tw2", 1, 1, 1, 6);
  }
  b.pool(PLOT / 2 - 4.5, PLOT / 2 - 4.5, 0.08, 9, 9, "#ffe08a").halo(PLOT / 2, PLOT / 2, 2.7, 4.4, "#6a5c26");
  const G = b.group();
  G.position.set(ox, 0, oy);
  G.userData.t = "take:" + i;
  return G;
}
function plotModel(i, m) {
  const h = world.homes[i],
    [ox, oy] = world.lots[i],
    b = new Batch(),
    g = gate(i);
  world.seed = h.n * 37 + 5;
  for (const q of slabsOf(h, g)) b.at(q.x, q.y, 0.05, q.r, 1, () => b.box(-q.w / 2, -q.d / 2, 0, q.w, q.d, 0.06, m.snow ? "#c3c7d6" : "#cfc4ae", "st", 0.05));
  if (h.fence) {
    const f = h.fence,
      dr = (x, y, w, d) => {
        if (f == 3) {
          b.box(x, y, 0.05, Math.max(w, 0.3), Math.max(d, 0.3), 0.6, m.snow ? "#3d6b52" : "#4f8a4a", "sn", 0.1);
          if (m.snow) b.box(x + 0.02, y + 0.02, 0.63, Math.max(w, 0.3) - 0.04, Math.max(d, 0.3) - 0.04, 0.08, "#ffffff", "sn");
        } else {
          const c = f == 1 ? "#fbf7ee" : "#2e2b2b",
            n = Math.round(Math.max(w, d) * (f == 1 ? 3 : 2));
          for (let q = 0; q <= n; q++)
            b.box(
              x + (w > d ? (w * q) / n : 0) - 0.03,
              y + (d > w ? (d * q) / n : 0) - 0.03,
              0.05,
              w > d ? 0.09 : 0.06,
              d > w ? 0.09 : 0.06,
              f == 1 ? 0.5 : 0.62,
              c,
              "m",
              0.015,
            );
          for (const z of f == 1 ? [0.18, 0.36] : [0.12, 0.28, 0.44, 0.58]) b.box(x, y, z, Math.max(w, 0.05), Math.max(d, 0.05), 0.06, c, "m", 0.01);
        }
      },
      // Around the plot rather than on it: what stands along the edge never runs into it.
      e = f == 3 ? -0.36 : -0.15,
      E = PLOT + (f == 3 ? 0.06 : 0.1),
      long = E - e + (f == 3 ? 0.3 : 0.05);
    const top = g[1] == 0;
    dr(e, e, 0, long);
    dr(E, e, 0, long);
    for (const t of [0, 1]) {
      const y = t ? E : e;
      if (top == !t) {
        dr(e, y, g[0] - e - 0.1, 0);
        dr(g[0] + 2.1, y, E - g[0] - 2.1, 0);
      } else dr(e, y, long, 0);
    }
  }
  const [mx, my] = letterboxOf(g);
  b.cyl(mx, my, 0.05, 0.04, 0.05, 0.75, "#6d5a4a").box(mx - 0.2, my - 0.16, 0.78, 0.4, 0.32, 0.26, "#3f7fe0", "gl", 0.08);
  const G = b.group();
  G.position.set(ox, 0, oy);
  G.userData.t = "mail:" + i;
  return G;
}

/** What the end of that road does: it lets one into the forest, or the aura is there. */
const eastDoor = (y) => (barred() ? "aura:" : "est:") + y;
export function villageScene() {
  const m = air(),
    bl = new Set(),
    soft = new Set(),
    G = [],
    acts = [],
    labs = [],
    D = (g, t) => {
      if (t) g.userData.t = t;
      G.push(g);
      return g;
    };
  D(groundOf(airKey()));
  let stageChest = null;
  const smoke = [];
  const adB = (q, ox = 0, oy = 0, to = bl) => q.forEach(([x, y]) => to.add(x + ox + "," + (y + oy)));
  for (const i of world.offer) {
    // The one just chosen: its house is there.
    if (world.homes.some((h) => h.plot == i)) continue;
    G.push(barePlot(i, m));
    const { x, y } = lotOf(i);
    labs.push({ x: x + PLOT / 2, y: y + PLOT / 2, z: 2.6, n: "Libre", t: "take:" + i, c: "me" });
  }
  for (const c of gladesOf(world.ground).flatMap(gladeBlocks)) bl.add(c);
  world.homes.forEach((h, i) => {
    const [ox, oy] = world.lots[i];
    const shell = [h.rooms.map((a) => [a.x, a.y, a.t]), h.clad, h.wall, h.fr, h.win, h.lv, h.roof, h.sh, h.hr];
    D(
      keep(() => plotModel(i, m), "plot", h.id, ox, oy, shell, h.hx, h.hy, h.fence, h.yard),
      "mail:" + i,
    );
    const g = D(
      keep(() => ((world.seed = h.n + 3), houseModel(h, litH(h, m))), "house", h.id, shell, awake(h), h.lights),
      "house:" + i,
    );
    g.position.set(ox + h.hx, 0, oy + h.hy);
    adB(houseCells(h), ox, oy);
    h.yard.forEach((o, j) => {
      const y = keep(
        () => {
          const b = new Batch();
          world.seed = j * 91 + i + 3;
          buildGardenPiece(b, o, m, h);
          return b.group();
        },
        "yard",
        h.id,
        j,
        o.k,
        o.c,
        o.r,
        o.t,
        o.b,
        h.lights,
      );
      y.userData.t = isMine(i) ? "yard:" + j : null;
      G.push(y);
      // Two terraces side by side, or one over the other: never quite at the same height.
      y.position.set(ox + o.x, 0.08 + risen(h, o) + (GARDEN_PIECES[o.k].flat ? j * 0.003 : 0), oy + o.y);
      if (!GARDEN_PIECES[o.k].flat) adB(yardCellsOf(o), ox, oy, stopsOne("out", o.k) ? bl : soft);
    });
    const f = doorstep(h),
      [W, DD] = footprint(h);
    acts.push({
      x: ox + f[0][0],
      y: oy + f[0][1],
      t: "enter:" + i,
      n: isMine(i) ? "Rentrer chez " + ours(h) : "Entrer chez " + together(h.names),
    });
    // A word can always be left, board or no board: it goes in the letterbox.
    if (!world.edit && (!isMine(i) || h.word)) {
      const [u, v] = letterboxOf(world.gates[i]);
      acts.push({ x: ox + u - 0.5, y: oy + v - 0.5, t: "note:" + i, n: isMine(i) ? "Lire les petits mots" : `Glisser un mot ${h.names.length > 1 ? "aux habitants" : "à " + h.names[0]}`, rd: 1.25 });
    }
    if (isMine(i) && !world.edit && (world.chest || world.unlocked)) {
      const [x, y] = chestSpot(h, world.gates[i]);
      const c = chestModel();
      c.position.set(ox + x + 0.5, 0.07 + deckAt(h, x + 0.5, y + 0.5), oy + y + 0.5);
      c.userData.z = c.position.y;
      c.rotation.y = (-h.hr * Math.PI) / 2;
      c.scale.setScalar(0.82);
      stageChest = c;
      D(c, "chest");
      acts.push({ x: ox + x, y: oy + y, t: "chest", n: "Ouvrir le coffre", k: -0.6 });
    }
    labs.push({
      x: ox + h.hx + W / 2,
      y: oy + h.hy + DD / 2,
      z: 2 + (h.lv == 2 ? ST : 0) + (h.sh == 1 ? 0.5 : 1.5),
      n: family(h) + (awake(h) ? "" : " 💤") + (isMine(i) && world.unread ? " 📌" : ""),
      t: "house:" + i,
      c: isMine(i) ? "me" : "",
    });
    if (h.sh != 1 && m.lit && awake(h)) {
      const q = rects(h.rooms)[0],
        [w, d] = spanOf(h),
        u = q.x * OUTSIDE + 0.68 - w / 2,
        v = q.y * OUTSIDE + 0.58 - d / 2,
        [a, c] = [
          [u, v],
          [-v, u],
          [-u, -v],
          [v, -u],
        ][h.hr];
      smoke.push([ox + h.hx + W / 2 + a, oy + h.hy + DD / 2 + c, 0.7 + ST * (h.lv == 2 ? 2 : 1) + Math.min(q.w, q.d) * OUTSIDE * 0.46 + 0.1]);
    }
  });
  for (let x = 15; x < 27; x++)
    for (let y = 15; y < 27; y++)
      if ((Math.hypot(x - 20.5, y - 20.5) < 5 && !((x == 20 || x == 21) && y > 25)) || (x < 17 && y > 24) || (x > 24 && y > 24)) bl.add(x + "," + y);
  adB(SQUARE, 0, 0, soft);
  if (m.dec) adB(STREET_CELLS, 0, 0, soft);
  squareTrees(m).forEach(([x, y, s], n) => {
    const g = D(
      keep(() => squareTree(n, m, s), "tree", n),
      "shake:" + n,
    );
    g.position.set(x, 0.05, y);
    g.rotation.set(0, 0, 0);
    g.userData.tall = s * 2.3;
    acts.push({ x: x - 0.5, y: y - 0.5, t: "shake:" + n, n: m.snow ? "Secouer le sapin" : "Secouer l'arbre", rd: n == 4 ? 2.4 : 1.7, k: 0.3 });
  });
  const ag = new T.Mesh(new T.CylinderGeometry(4.8, 5.3, 6.5, 16), new T.MeshBasicMaterial({ visible: false }));
  ag.position.set(21, 3.2, 21);
  D(ag, "agora");
  acts.push({ x: 20.5, y: 26, t: "go", n: "Entrer dans l'Agora", k: -0.5 });
  labs.push({ x: 21, y: 21, z: 9, n: "L'Agora", t: "agora", c: "big", inside: 1 });
  wildBlocks(!!m.snow).forEach((c) => bl.add(c));
  treeCells().forEach((c) => soft.add(c));
  if (!world.edit) for (const p of PLACES) labs.push({ x: p.x, y: p.y, z: p.z, n: m.snow && p.n == "La mare" ? "La patinoire" : p.n, t: "walk:" + p.at, c: "far" });
  acts.push({ x: HILL.x + 0.6, y: HILL.y + 1, rd: 2.2, t: "view", n: "Regarder dans la longue-vue" });
  // The Lost Woods: everyone comes up to the sign, and the admins walk past it.
  const [gx, gy] = AT_GATE;
  if (!world.edit) labs.push({ x: GATE.x, y: GATE.y, z: 7.4, n: SITES.bois.n, t: "walk:" + AT_GATE, c: "far" });
  acts.push({ x: gx, y: gy, rd: 3, ...(opensTo("bois", world.builder) ? { t: "bois", n: SITES.bois.open ? "Entrer dans les Bois perdus" : "Passer derrière le panneau" } : { t: "site:bois", n: "Lire le panneau" }) });
  const { x0, y0, x1, y1 } = world.bounds;
  // At the end of the two roads to the south, the other town on its hill. A few steps out of the village, on either, the professor comes running (professor.js).
  if (!world.edit) for (const x of WAYS) labs.push({ x: x + 1, y: y1 + 4, z: 0.5, n: SITES.sud.n, t: "walk:" + [x, y1 + 4], c: "far" });
  G.push(farTown());
  // To the east, the tower over the trees, and across each road what keeps people away from it (data/east.ts).
  {
    const there = "aller:" + (barred() ? "aura" : "est");
    D(farWoods(), there);
    G.push(farTower());
    if (barred()) G.push(veil());
    for (const y of world.roads) {
      if (!world.edit) labs.push({ x: x1 + 0.4, y: y + 1, z: 3, n: "La forêt de l'est", t: "aller:" + eastDoor(y), c: "far" });
      acts.push({ x: x1 - 1, y, rd: 2.6, t: eastDoor(y), n: barred() ? "Avancer vers l'aura" : "Entrer dans la forêt de l'est" });
      G.push(threshold(x1 + 0.6, y));
    }
  }
  return {
    doors: [...world.roads.map((y) => ({ x: x1 - 1, y: y + 0.5, side: "e", t: eastDoor(y), wide: 1.6 })), ...(opensTo("bois", world.builder) ? [{ x: EDGE.x0, y: gy + 0.5, side: "w", t: "bois", wide: 2 }] : []), ...(SITES.sud.open ? WAYS.map((x) => ({ x: x + 0.5, y: y1 + 4, side: "s", t: "sud", wide: 1.6 })) : [])],
    x0: Math.min(x0, WILD.x0, EDGE.x0),
    y0: WILD.y0,
    w: Math.max(x1, WILD.x1),
    h: y1 + 6,
    G,
    chest: stageChest,
    bl,
    soft,
    acts,
    labs,
    smoke,
    name: "Le village",
    ok: (x, y) => (x >= x0 && x < x1 && y >= y0 && y < y1) || inWild(x, y) || onEdge(x, y) || onSouthRoad(x, y, y1),
    pass: () => true,
    snow: m.dec ? (m.dec == "hall" ? 2 : 1) : 0,
  };
}

const litH = (h, m) => (awake(h) ? m : { ...m, lit: 0, off: 1 });

export function bandScene() {
  const m = air(),
    G = [],
    labs = [],
    smoke = [],
    ph = world.width <= 640,
    own = world.homes[mine()]?.up ? mine() : null,
    l0 = world.homes.map((h, i) => i).filter((i) => i != mine() && world.homes[i].up),
    l1 = l0.filter((i) => awake(world.homes[i])),
    asleep = l0.filter((i) => !l1.includes(i)),
    // On a phone: my house, and one more, somebody's who is here if possible; the same one until the page is left.
    l = ph
      ? [own, l0.includes(world.guest) ? world.guest : (world.guest = pick(l1.length ? l1 : l0))].filter((i) => i != null)
      : [own, ...l1, ...asleep].filter((i) => i != null),
    GA = ph ? 6.4 : 7.2,
    acts = [],
    Lf = l.filter((_, i) => i % 2 == 0),
    Rt = l.filter((_, i) => i % 2),
    w1 = (i) => spanOf(world.homes[i])[0] + 2.3,
    left = Lf.reduce((s, i) => s + w1(i), 0) + GA,
    right = Rt.reduce((s, i) => s + w1(i), 0) + GA,
    cx = left;
  world.band.cx = cx;
  const w = Math.round(left + right),
    b = new Batch();
  world.seed = 31;
  soil(b, cx, 6, m.g);
  b.box(-90, 8.4, -0.2, w + 180, 3, 0.23, m.rd, "pv", 0.02);
  b.at(cx, 2.6, 0, 0, 1, () => buildAgora(b, m));
  for (let i = 0; i < (ph ? 70 : 150); i++) {
    const x = -50 + rand() * (w + 100),
      y = -4 - rand() * 24,
      s = 1 + rand() * 0.9;
    if (m.snow || rand() < 0.45)
      pine(b, x, y, s, m.snow, 0, ["#2c6b4a", "#357553", "#2a5f56"][i % 3])
    else leafyTree(b, x, y, s * 1.1, m.dec ? ["#d9762c", "#c2482e", "#d9a02c"][i % 3] : m.leaf);
  }
  for (const x of [-14, -9, -4, w + 3, w + 8, w + 13]) pine(b, x, 4 + rand() * 3, 1.2, m.snow, 0);
  const at = (i, x) => {
    const h = world.homes[i],
      [W1, D] = spanOf(h),
      g = new Batch(),
      n = litH(h, m),
      y = 7.2 - D;
    g.at(0, 0, 0.03, 0, 1, () => buildHouse(g, h, n));
    const o = g.group();
    o.position.set(x, 0, y);
    o.userData.t = "house:" + i;
    G.push(o);
    acts.push({
      x: x + W1 / 2,
      y: 9.5,
      rd: W1 / 2 + 0.6,
      t: "enter:" + i,
      n: isMine(i) ? "Rentrer chez " + ours(h) : "Entrer chez " + together(h.names),
    });
    labs.push({
      x: x + W1 / 2,
      y: y + D / 2,
      z: 2.3 + (h.lv == 2 ? ST : 0) + (h.sh == 1 ? 0.4 : 1.3),
      n: ph && isMine(i) ? "Chez " + ours(h) : family(h) + (awake(h) ? "" : " 💤"),
      c: "hs" + (isMine(i) ? " me" : ""),
    });
    if (n.lit && h.sh != 1) {
      const q = rects(h.rooms)[0];
      smoke.push([x + q.x * OUTSIDE + 0.68, y + q.y * OUTSIDE + 0.58, 0.7 + ST * (h.lv == 2 ? 2 : 1) + Math.min(q.w, q.d) * OUTSIDE * 0.46 + 0.1]);
    }
    if (isMine(i) && world.chest) {
      const c = chestModel();
      c.position.set(x + W1 - 0.5, 0.05, 7.9);
      c.scale.setScalar(0.85);
      c.userData.t = "chest";
      G.push(c);
    }
    pine(b, x + W1 + 1.1, 6.6, 0.8, m.snow, m.dec == "noel" && n.lit && h.lights);
  };
  let x = cx - GA;
  for (const i of Lf) {
    x -= w1(i);
    at(i, x + 0.2);
  }
  x = cx + GA;
  for (const i of Rt) {
    at(i, x + 0.2);
    x += w1(i);
  }
  for (let q = 3; q < w; q += 9) lampPost(b, q, 8.1, m.lit);
  if (m.dec) dressBand(b, m.dec, w);
  G.push(b.group());
  labs.push({ x: cx, y: 2.6, z: 8.9, n: "L'Agora", c: "big", inside: 1 });
  acts.push({ x: cx, y: 9.5, rd: 4, t: "go", n: "Entrer dans l'Agora" });
  return {
    w,
    h: 14,
    G,
    bl: new Set(),
    acts,
    labs,
    smoke,
    name: "Le village",
    ok: (x, y) => y > 8 && y < 11,
    pass: () => true,
    snow: m.dec ? (m.dec == "hall" ? 2 : 1) : 0,
  };
}

/* ---- intérieurs ---- */
const surroundings = (b, m, w, h) => {
  world.dim = m.night || world.season == "hall" ? 0.3 : m.lit ? 0.42 : 0.86;
  b.cyl(w / 2, h / 2, -0.9, 90, 90, 0.6, m.lit ? nightOf(m) : shade(m.g, world.dim), "m", 48);
  world.seed = 23;
  for (let i = 0; i < 60; i++) {
    const s = rand(),
      x = s < 0.5 ? -3 - rand() * 14 : -8 + rand() * (w + 16),
      y = s < 0.5 ? -10 + rand() * (h + 8) : -3 - rand() * 13;
    b.at(0, 0, -0.35, 0, 1, () =>
      m.snow || rand() < 0.4 ? pine(b, x, y, 1.1 + rand() * 0.8, m.snow, 0) : leafyTree(b, x, y, 1.3 + rand() * 0.6, m.leaf),
    );
  }
  world.dim = 1;
};

/** What one can do by a piece of furniture. */
/** The mark of each, and how high it floats. */
const MARKS = { borne: ["🕹️", 2.35], recettes: ["📖", 1.75], ardoise: ["🍽️", 2.3], biblio: ["📚", 2.6], tableau: ["🏆", 2.95], liege: ["📌", 2.65] };
function useOf(o) {
  if (o.k == "liege") return "Lire les petits mots";
  if (o.k == "borne") return "Jouer à la borne d'arcade";
  if (o.k == "recettes") return "Ouvrir le livre de recettes";
  if (o.k == "ardoise") return "Lire l'ardoise des potlucks";
  if (o.k == "biblio") return "Regarder la bibliothèque";
  return o.w == world.me.id ? "Voir mes trophées" : "Voir les trophées " + deName(nameOf(o.w));
}

/** What each kind of floor is made of (bricks.js › MAT). */
const GROUND = { wood: "pq", tiles: "mb", carpet: "sn" };
export function homeScene(i) {
  const h = world.homes[i],
    m = air(),
    b = new Batch(),
    mx = Math.min(...h.rooms.map((a) => a.x)),
    mn = Math.min(...h.rooms.map((a) => a.y)),
    G = [],
    bl = new Set(),
    soft = new Set(),
    acts = [],
    labs = [],
    LT = [],
    slept = [];
  const tall = new Set(
    h.items
      .filter((o) => /tableau|ardoise|biblio|chem|borne|armoire|frigo|sapin|lavabo|ecran|cadres|etagere|miroir|horloge|pothos/.test(o.k))
      .flatMap((o) => cellsOf(o))
      .map(String),
  );
  /** Curtains hang at a window: how far along this wall of the room, null without any. */
  const curtained = (X, V, r) => {
    const o = h.items.find((c) => c.k == "rideaux" && c.r == r && Math.floor(c.x / ROOM) * ROOM == X && Math.floor(c.y / ROOM) * ROOM == V);
    return o ? (r ? o.y - V : o.x - X) : null;
  };
  G.push(
    keep(() => {
      const q = new Batch();
      surroundings(q, m, ROOM * 5, ROOM);
      return q.group();
    }, "around"),
  );
  const e = entryOf(h),
    dr = doorRoom(h),
    Hh = 2.9,
    xm = m.dec == "noel" && h.lights;
  const wallColor = (x, y, side) => INSIDE_COLORS[wallAt(h, [x, y, side])];
  /** Along a wall of a room, from the n-th cell on: each stretch of one colour, where it starts and how long it is. */
  const stretches = (colorOf, f, from = 0) => {
    for (let j = from, n; j < ROOM; j += n) {
      const c = colorOf(j);
      for (n = 1; j + n < ROOM && colorOf(j + n) == c; ) n++;
      f(j, n, c);
    }
  };
  /** A low wall inside: each side has its own colour. */
  const partition = (x, y, l, along, before, after) => {
    // While one builds, they are lower still: the lines behind them are within reach.
    const high = world.edit == "in" && world.walling ? 0.3 : 0.92;
    for (const [s, c] of [[-0.06, before], [0, after]])
      b.box(x + (along ? s : 0), y + (along ? 0 : s), 0, along ? 0.06 : l, along ? l : 0.06, high, shade(c, along ? 0.96 : 1), "pl", 0);
    b.box(x - (along ? 0.075 : 0), y - (along ? 0 : 0.075), high, along ? 0.15 : l, along ? l : 0.15, 0.04, "#fbf7ee", "m", 0.01);
  };
  h.rooms.forEach((a) => {
    const X = a.x * ROOM,
      V = a.y * ROOM;
    // The floor, in the largest rectangles of one colour, on its slab.
    b.box(X, V, -0.3, ROOM, ROOM, 0.28, FLOORS[a.f].c, "m", 0);
    const under = (x, y) => {
        const f = FLOORS[floorAt(h, [x, y])];
        return GROUND[f.of] + floorColor(f, [x, y]);
      },
      laid = new Set();
    for (let y = V; y < V + ROOM; y++)
      for (let x = X; x < X + ROOM; x++) {
        const k = under(x, y),
          free = (u, v) => u < X + ROOM && v < V + ROOM && !laid.has(u + "," + v) && under(u, v) == k;
        if (!free(x, y)) continue;
        let w = 1,
          d = 1;
        while (free(x + w, y)) w++;
        while (Array.from({ length: w }, (_, i) => x + i).every((u) => free(u, y + d))) d++;
        for (let u = x; u < x + w; u++) for (let v = y; v < y + d; v++) laid.add(u + "," + v);
        b.box(x, y, -0.02, w, d, 0.02, k.slice(2), k.slice(0, 2), 0);
      }
    const N = roomAt(h, a.x, a.y - 1),
      W = roomAt(h, a.x - 1, a.y);
    if (!N) {
      const z = a.y == mn ? Hh : 0.75;
      // Round the corner, unless the wall goes on there.
      const corner = W && !roomAt(h, a.x - 1, a.y - 1) ? 0 : 0.15;
      stretches((j) => wallColor(X + j, V, "n"), (j, n, c) => b.box(X + j - (j ? 0 : corner), V - 0.15, -0.3, n + (j ? 0 : corner), 0.15, z + 0.3, c, "pl", 0));
      b.box(X, V, 0, ROOM, 0.05, 0.16, "#fbf7ee", "m", 0.01);
      if (z > 1) {
        b.box(X - 0.15, V - 0.17, z, ROOM + 0.17, 0.2, 0.07, "#fbf7ee", "m", 0.01);
        const drawn = curtained(X, V, 0),
          k = drawn ?? [2, 3, 1, 4].find((x) => !tall.has(X + x + "," + V) && !tall.has(X + x + 1 + "," + V) && x < 5);
        if (k != null)
          b.at(X + k, V, 0, 0, 1, () => {
            const c = wallColor(X + k, V, "n");
            b.box(0.05, -0.02, 1, 1.9, 0.07, 1.4, "#fbf7ee", "m", 0.02)
              .pane(0.15, 0.06, 1.1, 0.82, 1.2, "on", windowSky())
              .pane(1.03, 0.06, 1.1, 0.82, 1.2, "on", windowSky())
              .box(-0.12, 0.02, 0.92, 2.24, 0.16, 0.08, "#fbf7ee");
            if (drawn == null)
              b.box(-0.2, 0.05, 0.95, 0.32, 0.08, 1.62, shade(c, 0.72), "pl", 0.03)
              .box(1.88, 0.05, 0.95, 0.32, 0.08, 1.62, shade(c, 0.72), "pl", 0.03)
              .box(-0.3, 0.08, 2.55, 2.6, 0.05, 0.05, "#8a6a3a", "me");
            if (!m.lit) b.pool(-0.4, 0.4, 0.02, 2.8, 3.4, "#b09a6a");
          });
      }
    }
    if (!W) {
      const z = a.x == mx ? Hh : 0.75;
      stretches((j) => wallColor(X, V + j, "w"), (j, n, c) => b.box(X - 0.15, V + j, -0.3, 0.15, n, z + 0.3, shade(c, 0.94), "pl", 0));
      b.box(X, V, 0, 0.05, ROOM, 0.16, "#fbf7ee", "m", 0.01);
      if (z > 1) {
        b.box(X - 0.17, V - 0.02, z, 0.2, ROOM + 0.02, 0.07, "#fbf7ee", "m", 0.01);
        const k = curtained(X, V, 3) ?? [2, 3, 1, 4, 0].find((y) => !tall.has(X + "," + (V + y)) && !tall.has(X + "," + (V + y + 1)) && y < 5);
        if (k != null)
          b.at(X, V + k + 2, 0, 3, 1, () =>
            b
              .box(0.05, -0.02, 1, 1.9, 0.07, 1.4, "#fbf7ee", "m", 0.02)
              .pane(0.15, 0.06, 1.1, 0.82, 1.2, "on", windowSky())
              .pane(1.03, 0.06, 1.1, 0.82, 1.2, "on", windowSky())
              .box(-0.12, 0.02, 0.92, 2.24, 0.16, 0.08, "#fbf7ee"),
          );
      }
    }
    if (xm) {
      if (!N && a.y == mn)
        for (let j = 0; j < 15; j++) b.bulb(X + (j * ROOM) / 15, 0.12 + V, 2.72 - Math.sin((j / 15) * Math.PI * 3) ** 2 * 0.22, j, 0.06);
      if (!W && a.x == mx)
        for (let j = 0; j < 15; j++) b.bulb(X + 0.12, V + (j * ROOM) / 15, 2.72 - Math.sin((j / 15) * Math.PI * 3) ** 2 * 0.22, j, 0.06);
    }
    const n1 = roomAt(h, a.x + 1, a.y),
      n2 = roomAt(h, a.x, a.y + 1);
    if (!n2) {
      const fc = FRAMES[h.fr];
      if (h.win == 2) {
        for (let j = 0; j < 3; j++) {
          if (a == dr && j == 0) continue;
          b.box(X + j * 2 + 0.02, V + ROOM - 0.04, 0, 1.96, 0.04, 2.3, "#cfe8f6", "gs", 0).box(
            X + j * 2 + 1.97,
            V + ROOM - 0.06,
            0,
            0.06,
            0.07,
            2.36,
            fc,
            "m",
            0.01,
          );
        }
        b.box(X, V + ROOM - 0.06, 2.32, ROOM, 0.07, 0.07, fc, "m", 0.01);
      } else stretches((j) => wallColor(X + j, V + ROOM - 1, "s"), (j, n, c) => b.box(X + j, V + ROOM - 0.08, 0, n, 0.08, 0.2, c, "pl", 0), a == dr ? 2 : 0);
    }
    if (!n1) stretches((j) => wallColor(X + ROOM - 1, V + j, "e"), (j, n, c) => b.box(X + ROOM - 0.08, V + j, 0, 0.08, n, 0.2, shade(c, 0.94), "pl", 0));
  });
  b.box(e[0] - 0.4, e[1] + 0.3, 0.01, 1.3, 0.56, 0.04, "#8a5a35", "pl", 0.01);
  G.push(wayOut("home", e[0] + 0.25, e[1] + 1).group());
  // Between the rooms and wherever one was built; those in a row are drawn as one.
  const shut = walling(h),
    colors = (l) => sidesOf(l).map(([x, y], n) => wallColor(x, y, l[0] == "v" ? (n ? "w" : "e") : n ? "n" : "s")),
    done = new Set(),
    lines = innerLines(h),
    inside = new Set(lines.map(lineKey));
  for (const line of lines) {
    const [o, x, y] = line;
    if (done.has(lineKey(line)) || !shut(line)) continue;
    const [p, q] = colors(line),
      at = (n) => (o == "v" ? [o, x, y + n] : [o, x + n, y]),
      same = (l) => inside.has(lineKey(l)) && shut(l) && colors(l).every((c, n) => c == [p, q][n]);
    let n = 1;
    while (same(at(n))) done.add(lineKey(at(n++)));
    partition(x, y, n, o == "v", p, q);
  }
  G.push(b.group());
  // Rugs lie one over the other, and over the mat of the entrance: never at the same height.
  let rugs = 0;
  h.items.forEach((o, j) => {
    const dry = !world.edit && h.dry.has(j);
    const g = keep(() => pieceModel(dry ? { ...o, dry } : o, h), "it", j, dry, o.k, o.c, o.r, o.t, o.b, o.s, o.w, o.g, o.k == "liege" ? h.notes : 0, o.w ? [nameOf(o.w), world.trophies[o.w]] : 0);
    g.position.set(o.x, PIECES[o.k].flat ? ++rugs * 0.024 : 0, o.y);
    g.userData.t = "it:" + j;
    G.push(g);
    if (onFloor(o.k)) cellsOf(o).forEach((q) => (stopsOne("in", o.k) ? bl : soft).add(q + ""));
    const f = PIECES[o.k],
      [w, d] = sizeOf(o);
    if (f.l) {
      const u = f.l[0] - f.w / 2,
        v = f.l[1] - f.d / 2,
        [x, y] = [
          [u, v],
          [-v, u],
          [-u, -v],
          [v, -u],
        ][o.r || 0];
      LT.push([o.x + w / 2 + x, o.y + d / 2 + y, f.l[2], o.k == "chem" ? "#ff8a3a" : "#ffc27a"]);
    }
    if (f.use)
      acts.push({
        x: o.x + w / 2 - 0.5,
        y: o.y + d / 2 - 0.5,
        t: "it:" + j,
        n: useOf(o),
        rd: 1.7,
      });
    if (dry) {
      const at = { x: o.x + w / 2, y: o.y + d / 2, t: "it:" + j };
      acts.push({ ...at, x: at.x - 0.5, y: at.y - 0.5, n: "Arroser " + PLANTS[o.k].the, rd: 1.7 });
      labs.push({ ...at, z: heightOf("in", o.k) + 0.3, n: "💧", c: "use dry", al: "Arroser " + PLANTS[o.k].the });
    }
    // What opens something says so: a mark floats over it.
    if (!f.use) return;
    const at = { x: o.x + w / 2, y: o.y + d / 2, z: MARKS[o.k][1], t: "it:" + j, al: useOf(o) };
    if (o.k != "liege" || !h.word) return labs.push({ ...at, n: MARKS[o.k][0], c: "use" });
    // The last word, to be read from the door.
    const fresh = isMine(i) ? world.unread : 0;
    labs.push({ ...at, z: 2.5, n: h.word.text, by: fresh ? `${h.word.author} · ${fresh > 1 ? fresh + " nouveaux mots" : "nouveau"}` : h.word.author, paper: NOTE_COLORS[h.word.color], c: "word" + (fresh ? " new" : ""), al: `${useOf(o)}. Le dernier, de ${h.word.author} : ${h.word.text}` });
  });
  const lits = world.edit ? [] : h.items.filter((o) => o.k == "lit"),
    lit = lits[0],
    /* dans un lit : l'avatar, le matelas et la couette ; s, la taille du dormeur */
    couche = (l, o, dx, s, tag, n) => {
      const [w, d] = sizeOf(l),
        bb = l.k == "berceau",
        c = new T.Group(),
        z = villager({ ...o, ex: 4, ht: 0, gl: 0, ac: 0, to: 0, mo: 1, ta: 1 }),
        k = new Batch();
      z.rotation.x = -1.12;
      z.scale.setScalar(s);
      z.position.set(dx, 0.5, bb ? 0.12 : 0.3 * s);
      if (bb)
        k.box(-0.9, -0.95, 0.36, 1.8, 0.5, 0.22, "#ffffff", "m", 0.1)
          .box(-0.88, -0.2, 0.3, 1.76, 1.12, 0.6, colorOf(l), "m", 0.22)
          .box(-0.89, -0.3, 0.36, 1.78, 0.3, 0.56, "#fffaf0", "m", 0.14);
      else
        k.box(-0.95, -1.4, 0.42, 1.9, 0.6, 0.3, "#ffffff", "m", 0.14)
          .box(-0.99, -0.3, 0.36, 1.98, 1.74, 0.6, colorOf(l), "m", 0.24)
          .box(-1, -0.42, 0.42, 2, 0.34, 0.58, "#fffaf0", "m", 0.15);
      c.add(z, k.group());
      if (bb) {
        c.scale.setScalar(0.44);
        c.position.set(l.x + w / 2, 0.22, l.y + d / 2);
      } else c.position.set(l.x + w / 2, 0, l.y + d / 2);
      c.rotation.y = (-(l.r || 0) * Math.PI) / 2;
      c.userData.t = "dort:" + tag;
      slept.push(l);
      G.push(c);
      labs.push({ x: l.x + w / 2 + dx, y: l.y + 0.7, z: bb ? 1.7 : 1.75, n: n + " dort", t: "dort:" + tag, c: "zz" });
    };
  // Who has never come isn't asleep there: they aren't there at all.
  h.who.forEach((n, j) => {
    if (!online(n) && lit && h.came.includes(n)) couche(lit, personOf(n).o, h.who.length > 1 ? (j ? 0.5 : -0.5) : 0, 1, n, nameOf(n));
  });
  if (!world.edit) {
    const ber = h.items.filter((o) => o.k == "berceau"),
      nuit = !awake(h);
    let nb = 0,
      ng = 0;
    (h.kids || []).forEach((k, j) => {
      // One bed only: it is theirs while their parents are up.
      const l = k.baby ? ber[nb++] : (nuit || abed(k)) && (lits[1 + ng++] ?? (ng == 1 && !h.who.some((n) => !online(n) && h.came.includes(n)) ? lit : null));
      if (l) couche(l, k.o, 0, k.baby ? 0.9 : 0.78, "kid:" + j, k.n);
    });
  }
  if (world.edit && world.growing)
    roomSpots(h).forEach(([x, y]) => {
      const b = new Batch();
      b.box(x * ROOM + 0.2, y * ROOM + 0.2, -0.2, ROOM - 0.4, ROOM - 0.4, 0.08, "#1f6b4f", "m", 0.03);
      const g = b.group();
      g.userData.t = `new:${x}:${y}`;
      G.push(g);
      labs.push({ x: x * ROOM + 3, y: y * ROOM + 3, z: 0.1, n: "+", t: `new:${x}:${y}`, c: "plus", al: "Ajouter une pièce ici" });
    });
  // What one can do for fun, there as at home.
  h.items.forEach((o, j) => {
    const all = anticsOf(o, slept).map((how, n) => ({ t: `farce:${j}:${n}`, n: how.n })),
      [w, d] = sizeOf(o);
    if (all.length) acts.push({ x: o.x + w / 2 - 0.5, y: o.y + d / 2 - 0.5, t: all[0].t, n: all.map((c) => c.n).join(), rd: Math.max(w, d) / 2 + 0.8, all });
  });
  return {
    slept,
    w: Math.max(...h.rooms.map((a) => a.x + 1)) * ROOM,
    h: Math.max(...h.rooms.map((a) => a.y + 1)) * ROOM,
    G,
    bl,
    soft,
    acts,
    labs,
    LT,
    name: "Chez " + (isMine(i) ? ours(h) : together(h.names)),
    exit: e,
    ok: (x, y) => !!roomAt(h, (x / ROOM) | 0, (y / ROOM) | 0),
    pass: passage(h),
    big: world.edit && world.growing ? roomSpots(h) : [],
  };
}

/** The corners of the Agora: their name, colour and place. What they open is the page's business (ui/places.ts). */
export const CORNERS = {
  fete: ["L'espace fête", "#39ffb0", 13, 15.5],
  salon: ["Le salon", "#ffcc29", 9.5, 4],
  media: ["La médiathèque", "#ff9a5a", 6, 10],
  pret: ["La Prêtothèque", "#ff9a5a", 17, 3.5],
  table: ["La table de jeux", "#ffcc29", 7, 19],
  arene: ["L'arène", "#ffcc29", 19, 18.5],
  affiche: ["Le panneau", "#d58bff", 20.5, 9.5],
};

/** What stands in the hall, and where. `s`: larger than anywhere else. */
function furnished(m) {
  const hall = world.season == "hall",
    all = [],
    a = (k, x, y, z, c = 0, r = 0, g) => all.push({ k, x, y, c, r, g, z: k == "borne" ? k : z, notes: k == "panneau" ? world.board.notes : undefined });
  a("chem", 8, 1, "salon");
  a("canape", 8, 5, "salon", 1, 2);
  a("fauteuil", 10, 3, "salon", 4, 1);
  a("table", 8, 3, "salon");
  // At night it sleeps at someone's: only its cushion is left.
  a(catIsOut() ? "pouf" : "chat", 10, 2, "salon", catIsOut() ? 1 : 0);
  a("outils", 15, 1, "pret");
  a("outils", 17, 1, "pret");
  a("comptoir", 16, 4, "pret");
  a("ecran", 4, 8, "media");
  a("fauteuil", 4, 11, "media", 0, 2);
  a("fauteuil", 6, 11, "media", 3, 2);
  a("presentoir", 7, 8, "media");
  a("panneau", 19, 8, "affiche", 0, 1);
  a("biblio", 2, 16, "table", 0, 3);
  a("manger", 6, 18, "table");
  a("pouf", 6, 17, "table", 1);
  a("pouf", 7, 17, "table", 4);
  a("pouf", 4, 19, "table", 2);
  a("duel", 18, 18, "arene");
  a("gradin", 17, 15, "arene");
  a("borne", 16, 16, "arene", 2, 3, "dindon");
  a("borne", 16, 17, "arene", 3, 3, "pigeon");
  /** Something of the feast, larger than anywhere else. */
  const large = (k, x, y, s) => {
    a(k, x, y, "fete");
    all[all.length - 1].s = s;
  };
  if (hall) {
    a("chaud", 13, 12, "fete");
    for (const [x, y] of [
      [11, 11],
      [15, 14],
      [11, 14],
    ])
      a("citr", x, y, "fete");
    a("fant", 15, 11, "fete");
    a("squel", 9, 9, "salon");
    a("toile", 19, 11, "pret");
  } else if (m.dec) {
    large("grand", 12, 12, 1.2);
    a(m.ny ? "champ" : "bonh", 15, 12, "fete");
    a(m.ny ? "champ" : "lutin", 10, 12, "fete");
    a("train", 14, 14, "fete");
    a("cadeaux", 11, 14, "fete");
    if (m.ny) a("boule26", 13, 15, "fete");
  } else {
    // To sit down under the tree.
    for (const [x, y, c] of [
      [9, 14, 1],
      [11, 16, 4],
      [15, 15, 2],
      [16, 11, 3],
    ])
      a("pouf", x, y, "fete", c);
  }
  return all;
}
function floorOf(m, items) {
  const hall = world.season == "hall",
    fc = hall ? "#4a2d6b" : m.ny ? "#23285f" : m.dec ? "#a52533" : "#2f8f78";
  return hallFloor(m.lit, {
    cloth: hall ? "#3d2158" : m.ny ? "#1f2553" : "#7d1f2e",
    tree: m.dec ? fc : null,
    rugs: [
      [7.6, 3.1, 3.7, 3.6, "#2f5f48"],
      [15.1, 2.6, 3.6, 3.2, "#34486f"],
      [3.1, 8.2, 5.2, 4.6, "#7d2f2e"],
      [4.6, 16.4, 5.4, 5, "#4b3a6c"],
      [16.2, 16, 5.4, 5.4, "#5d1c30"],
    ],
    under: items.map((o) => [o.x, o.y, ...sizeOf(o)]),
  });
}
/** The hall's furniture as it stands, from one visit to the next: { key, G, steps }. */
let stood = null;
function* install(m, all, G) {
  const b = new Batch();
  surroundings(b, m, HALL, HALL);
  yield;
  G.push(greens(b, m));
  if (!m.dec) {
    const t = new Batch();
    agoraTree(t, new Set());
    const g = t.group();
    g.position.set(MID, 0, MID);
    g.scale.setScalar(1.05);
    G.push(g);
  }
  if (m.ny) {
    b.sph(17, 9, 4.1, 0.6, "#aeb6cc", "me", 1, 1, 1, 20);
    for (let i = 0; i < 60; i++) {
      const z = 1 - (2 * (i + 0.5)) / 60,
        q = Math.sqrt(1 - z * z),
        a = i * 2.4;
      b.box(
        17 + Math.cos(a) * q * 0.58 - 0.06,
        9 + Math.sin(a) * q * 0.58 - 0.06,
        4.1 + z * 0.58 - 0.06,
        0.12,
        0.12,
        0.12,
        ["#ff5fbd", "#ffe26a", "#39ffb0", "#8ec5ff"][i % 4],
        i % 2 ? "tw" : "tw2",
        0.02,
      );
    }
    b.cyl(17, 9, 4.65, 0.015, 0.015, 9, "#c9ced8").halo(17, 9, 4.1, 5, "#6a5aa0");
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.4;
      b.pool(MID + Math.cos(a) * 4.6 - 0.7, MID + Math.sin(a) * 3.8 - 0.7, 0.07, 1.4, 1.4, ["#ff5fbd", "#ffe26a", "#39ffb0", "#8ec5ff"][i % 4]);
    }
  }
  G.push(b.group());
  yield;
  for (const o of all) {
    const { s, ...it } = o,
      { k, x, y, z } = it,
      q = pieceModel(it);
    q.position.set(x, 0, y);
    if (s) {
      const [u, v] = sizeOf({ k, x, y, r: 0 });
      q.scale.setScalar(s);
      q.position.set(x + u / 2 - (u / 2) * s, 0, y + v / 2 - (v / 2) * s);
    }
    q.userData.t = k == "borne" ? "borne" : "z:" + z;
    G.push(q);
    yield;
  }
  G.push(weld(G, 6000));
  for (const g of G) g.userData.kept = true;
}
/** Starts again only when something has changed: the hour, the season, a note on the board. */
function settled(m, all) {
  const key = airKey() + JSON.stringify(all);
  if (stood?.key != key) {
    stood?.G.forEach(drop);
    const G = [];
    stood = { key, G, steps: install(m, all, G) };
  }
  return stood;
}
/** One more step towards the hall, while nobody moves: its walls, then its floor. The materials to make ready once all is there. */
export function prepareAgora(seen) {
  const m = air(),
    walls = prepareHall(m);
  if (!walls || walls == seen) return null;
  const all = furnished(m);
  if (!settled(m, all).steps.next().done) return null;
  const floor = floorOf(m, all);
  if (!floor) return null;
  return { walls, all: [floor.material, ...[walls.round, ...walls.flatMap((w) => w.parts), ...stood.G].flatMap(stuffOf)] };
}
const stuffOf = (g) => {
  const all = [];
  g.traverseVisible((o) => o.isMesh && all.push(o.material));
  return all;
};
export function agoraScene() {
  const m = air(),
    w = HALL,
    h = HALL,
    hall = world.season == "hall",
    G = [],
    bl = new Set(),
    soft = new Set(),
    acts = [],
    labs = [],
    items = [];
  const walls = greatHall(m, G);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (!within(x + 0.5, y + 0.5) && !(x > 10 && x < 15)) bl.add(x + "," + y);
  if (!m.dec) agoraTree(new Batch(), bl);
  const all = furnished(m),
    rest = settled(m, all);
  while (!rest.steps.next().done);
  G.push(...rest.G);
  for (const o of all) {
    items.push(o);
    cellsOf(o).forEach((v) => (stopsOne("in", o.k) ? bl : soft).add(v + ""));
  }
  let floor;
  while (!(floor = floorOf(m, items)));
  G.push(floor);
  for (const k in CORNERS) {
    const z = CORNERS[k];
    labs.push({
      x: z[2],
      y: z[3],
      z: k == "fete" ? (m.dec == "noel" ? 5 : 2.4) : k == "affiche" ? 2.6 : 2.9,
      n: z[0],
      t: "z:" + k,
      c: "zn",
      col: z[1],
    });
    const words = { t: "z:" + k, n: "Lire les petits mots" };
    acts.push({ x: z[2] - 0.5, y: z[3] - 0.5, ...(k == "affiche" ? { ...words, rd: 2, all: [words, { t: "dates", n: "Les dates du club" }] } : { t: "z:" + k, n: z[0] + " : regarder", rd: 3 }) });
  }
  // The last word for everyone, readable from afar.
  const { word } = world.board;
  if (word) labs.push({ x: CORNERS.affiche[2], y: CORNERS.affiche[3], z: 3.5, t: "z:affiche", n: word.text, by: word.author, paper: NOTE_COLORS[word.color], c: "word", al: `Lire les petits mots du club. Le dernier, de ${word.author} : ${word.text}` });
  const ways = [];
  for (const o of wings()) {
    const read = "aile:" + o.id,
      // Where its door leads, for whoever it lets through.
      to = o.open ? "vernissage" : o.hers ? "hers:-2" : o.may ? "temple:" + o.seat : null,
      t = o.open ? o.id : o.hers ? "porte:-2" : o.may ? "portail:" + o.seat : read,
      n = o.open ? "Entrer au musée" : o.hers ? "Entrer dans le temple" : o.may ? "Passer derrière le panneau" : "Lire le panneau",
      { x, y, a } = WALLS[o.side],
      [u, v] = [Math.sin(a), Math.cos(a)];
    labs.push({ x: x + u * 0.4, y: y + v * 0.4, z: o.open ? 6.45 : 5.35, n: o.name, t, c: "zn", col: o.glow });
    if (to) ways.push({ x: x + u * 0.7 - 0.5, y: y + v * 0.7 - 0.5, side: [-u, -v], t: to });
    acts.push({ x: x + u * 1.4 - 0.5, y: y + v * 1.4 - 0.5, t: to ?? read, n, ...(to?.startsWith("temple") && { all: [{ t: to, n }, { t: read, n: "Lire le panneau" }] }), rd: o.open ? 1.3 : 1.8, k: -0.6 });
  }
  acts.push(
    { x: 17, y: 16.4, t: "borne", n: "Ouvrir la borne d'arcade", rd: 1.6, k: -2 },
  );
  return {
    w,
    h,
    G,
    bl,
    soft,
    acts,
    labs,
    items,
    LT: [
      [9, 2, 0.8, "#ff8a3a"],
      [MID, 3.2, 4, "#ffcf8e"],
      [7, 18, 4.6, hall ? "#9aff6a" : "#ffb870"],
      [19, 18, 4.6, hall ? "#9aff6a" : "#ffb870"],
    ],
    name: "L'Agora",
    exit: [13, 25],
    doors: ways,
    walls,
    ok: () => true,
    pass: () => true,
  };
}

export const coarse = matchMedia("(pointer:coarse)").matches;
