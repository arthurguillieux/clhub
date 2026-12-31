import * as T from "three";
import { H, Kit, W, dice, lin, misty } from "./books";
/** The great hall of the library: four storeys one can walk, and as many as one likes above and below. */
export const X = 12.5, Z = 17.5, HS = 5.2;
const GOLD = "#b98a34",
  WALNUT = "#4a2913",
  DARK = "#2c170b",
  BLUE = "#24489a",
  NAVY = "#0f1c42",
  CREAM = "#6b4425",
  IN = 9.6,
  two = (f) => (f(-1), f(1));
const BRIDGE = { 2: 8, 3: -1.6 };
export const DOOR = (k) => (k % 2 ? 1 : -1);
// which wall has the storey's door
export const DOOR_Z = -8.75;
const well = (x, z) => Math.abs(x) > 3.75 && Math.abs(x) < 7.5 && ((z > -7.5 && z < 1.25) || (z > 3.75 && z < 12.5));
/** Where one walks: rectangles, some of them sloping. */
export const FLOOR = [];
const walk = (x0, x1, z0, z1, y, y1 = y) => FLOOR.push({ x0, x1, z0, z1, y, y1 });
walk(-3.3, 3.3, -11.7, 17, 0);
walk(-12, 12, -13, -7.9, 0);
walk(-12, 12, 12.9, 17, 0);
walk(-12, 12, 1.6, 3.4, 0);
walk(-12, -9.9, -13, 17, 0);
walk(-12, -7.9, -13, 1.6, 0);
walk(7.9, 12, -13, 17, 0);
walk(-10, -7.8, 12, 13.2, 0);
for (const k of [1, 2, 3]) {
  const y = k * HS;
  two((s) => {
    walk(s < 0 ? -12 : 9.9, s < 0 ? -9.9 : 12, -17, 17, y);
    walk(s < 0 ? -12 : 8, s < 0 ? -8 : 12, -17, -14.4, y);
  });
  walk(-12, 12, 14.9, 17, y);
  if (BRIDGE[k] != null) walk(-12, 12, BRIDGE[k] - 0.65, BRIDGE[k] + 0.65, y);
  const s = k % 2 ? -1 : 1;
  // the flight that comes up to this storey
  walk(s < 0 ? -9.4 : 7.8, s < 0 ? -7.8 : 9.4, 2, 12.4, y, y - HS);
  walk(s < 0 ? -12 : 7.8, s < 0 ? -7.8 : 12, 0.1, 2.2, y);
  if (k > 1) walk(s < 0 ? -12 : 7.8, s < 0 ? -7.8 : 12, 12.2, 15.2, y - HS);
}
/** Tables and chairs one goes around. */
export const BLOCKS = [[8.6, 11, 5, 11.6], [-11.4, -9.9, -12.9, -11.2]];

/** How far the storeys go, down and up. */
const LOW = -26, TOP = 30;
/** A ceiling in coffers: beams, blue panels, a gilded rose in each; its lowest point is `y`. */
export function coffers(k, x, y, z, w, d, plain = false) {
  const n = Math.max(1, Math.round(w / 1.45)), m = Math.max(1, Math.round(d / 1.45)), [a, b] = [w / n, d / m];
  k.box(x, y + 0.13, z, w, 0.02, d, "#1f3cb8", { skip: "tfbrl" });
  for (let i = 0; i <= n; i++) k.box(x - w / 2 + i * a, y, z, 0.17, 0.15, d, "#5a3318", { skip: "tfb" });
  for (let j = 0; j <= m; j++) k.box(x, y + 0.004, z - d / 2 + j * b, w, 0.15, 0.17, "#5a3318", { skip: "trl" });
  if (!plain) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [p, q] = [x - w / 2 + (i + 0.5) * a, z - d / 2 + (j + 0.5) * b];
    k.box(p, y + 0.115, q, a * 0.62, 0.02, b * 0.62, GOLD, { skip: "tfbrl" }).box(p, y + 0.105, q, a * 0.5, 0.02, b * 0.5, "#2d54d0", { skip: "tfbrl" }).box(p, y + 0.09, q, 0.24, 0.03, 0.24, "#ffe2a0", { skip: "t", ry: Math.PI / 4 });
  }
}
export function hall() {
  const G = new T.Group(),
    k = new Kit(),
    glass = new Kit(),
    list = [],
    r = dice(5),
    rail = (a, b, y) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(d / 1.25)),
        at = (i, h) => [a[0] + ((b[0] - a[0]) * i) / n, y + h, a[1] + ((b[1] - a[1]) * i) / n];
      k.rod(at(0, 0.92), at(n, 0.92), 0.05, GOLD).rod(at(0, 0.14), at(n, 0.14), 0.025, GOLD, 5);
      for (let i = 0; i <= n; i++) {
        const p = at(i, 0);
        k.box(...p, 0.1, 0.95, 0.1, DARK, { skip: "u" }).ball(p[0], y + 1.03, p[2], 0.075, GOLD, 1, 1, 1, 7);
        if (i < n) for (let j = 1; j < 4; j++) k.rod(at(i + j / 4, 0.14), at(i + j / 4, 0.92), 0.014, "#8a6a2c", 4);
      }
    },
    edge = (fix, along, y, gaps, turned) => {
      let z = along[0];
      for (const [a, b] of [...gaps.sort((p, q) => p[0] - q[0]), [along[1], 0]]) {
        if (a - z > 0.3) turned ? rail([z, fix], [a, fix], y) : rail([fix, z], [fix, a], y);
        z = b;
      }
    };
  // ── The floor, in tiles; its wells, over which one leans.
  for (let i = -10; i < 10; i++) for (let j = -14; j < 14; j++) {
    const x = (i + 0.5) * 1.25, z = (j + 0.5) * 1.25;
    if (well(x, z)) continue;
    const c = lin(CREAM).multiplyScalar(0.8 + r() * 0.24);
    if ((i + j) % 2) glass.box(x, -0.02, z, 1.25, 0.02, 1.25, "#2c5296", { skip: "bfrlu" }); else k.box(x, -0.14, z, 1.24, 0.14, 1.24, c, { skip: "u" });
  }
  for (let i = -10; i <= 10; i++) two((s) => k.box(i * 1.25, -0.16, s * 15, 0.09, 0.165, 5, GOLD, { skip: "u" }).box(i * 1.25, -0.16, 2.5, 0.09, 0.165, Math.abs(i) > 2 && Math.abs(i) < 7 ? 2.4 : 5, GOLD, { skip: "u" }));
  for (let i = -10; i <= 10; i++) if (Math.abs(i) < 4 || Math.abs(i) > 5) k.box(i * 1.25, -0.16, -2.5, 0.09, 0.165, 20, GOLD, { skip: "u" }).box(i * 1.25, -0.16, 8.1, 0.09, 0.165, 8.8, GOLD, { skip: "u" });
  two((s) => {
    for (const [z0, z1] of [[-7.5, 1.25], [3.75, 12.5]]) {
      const [a, b] = [s * 3.75, s * 7.5], zm = (z0 + z1) / 2;
      for (const x of [a, b]) {
        k.box(x, -0.5, zm, 0.16, 0.52, z1 - z0 + 0.16, GOLD);
        rail([x, z0], [x, z1], 0);
      }
      for (const z of [z0, z1]) {
        k.box((a + b) / 2, -0.5, z, 3.75, 0.52, 0.16, GOLD);
        rail([a, z], [b, z], 0);
      }
    }
  });
  // The long carpet.
  k.box(0, 0, 2.4, 2.7, 0.02, 28.8, GOLD, { skip: "u" }).box(0, 0.004, 2.4, 2.5, 0.02, 28.6, NAVY, { skip: "u" }).box(0, 0.008, 2.4, 1.9, 0.02, 28.6, BLUE, { skip: "u" });
  for (let z = -11; z < 17; z += 1.4) if (Math.abs(z - 2.5) > 2.6) k.box(0, 0.012, z, 0.42, 0.02, 0.42, GOLD, { skip: "u", ry: Math.PI / 4 });
  // ── The galleries.
  for (const n of [1, 2, 3]) {
    const y = n * HS,
      slab = (x, z, w, d) => {
        k.box(x, y - 0.32, z, w, 0.32, d, WALNUT);
        coffers(k, x, y - 0.47, z, w, d);
        return k;
      },
      s = n % 2 ? -1 : 1;
    two((q) => {
      slab(q * 11.05, 0, 2.9, 35);
      slab(q * 8.6, -16, 2, 3);
      k.box(q * IN, y - 0.4, 0, 0.12, 0.5, 35, GOLD);
      k.box(q * 11.05, y, 0, 1.3, 0.015, 34, BLUE, { skip: "u" });
      rail([q * 7.6, -17.4], [q * 7.6, -14.5], y);
      rail([q * 7.6, -14.5], [q * IN, -14.5], y);
    });
    slab(0, 16.05, 19.2, 2.9);
    k.box(0, y - 0.4, 14.6, 19.2, 0.5, 0.12, GOLD).box(0, y, 16.05, 19, 0.015, 1.3, BLUE, { skip: "u" });
    const zb = BRIDGE[n];
    if (zb != null) {
      slab(0, zb, 19.2, 1.7);
      k.box(0, y, zb, 19.2, 0.015, 0.8, BLUE, { skip: "u" });
      two((q) => rail([-IN, zb + q * 0.85], [IN, zb + q * 0.85], y));
      // Its consoles, under the bridge.
    two((q) => {
        for (let i = 0; i < 7; i++) k.box(q * (9.3 - i * 0.55), y - 0.32 - (7 - i) * 0.17, zb, 0.56, (7 - i) * 0.17, 0.5, DARK);
      });
    }
    slab(s * 8.6, 1.1, 2, 2.3);
    const up = [[0, 2.25]], gap = zb == null ? [] : [[zb - 0.85, zb + 0.85]];
    two((q) => {
      const g = [...gap];
      if (q == s) g.push(...up);
      if (n < 3 && q == -s) g.push([12.2, 14.6]);
      edge(q * IN, [-14.5, 14.6], y, g);
    });
    rail([s * 7.6, 0], [s * 7.6, 2.25], y);
    rail([s * 7.6, 0], [s * IN, 0], y);
    if (n < 3) {
      slab(-s * 8.6, 13.4, 2, 2.4);
      rail([-s * 7.6, 12.2], [-s * 7.6, 14.6], y);
      rail([-IN, 14.6], [IN, 14.6], y);
    } else rail([-IN, 14.6], [IN, 14.6], y);
    // The flight that comes up here.
    const steps = 26;
    for (let i = 0; i < steps; i++) {
      const z = 12.2 - ((i + 0.5) / steps) * 10, h = y - HS + ((i + 1) / steps) * HS;
      k.box(s * 8.6, h - 0.34, z, 1.9, 0.34, 10 / steps + 0.02, WALNUT, { skip: "b" }).box(s * 8.6, h, z, 1.1, 0.012, 10 / steps + 0.02, BLUE, { skip: "u" });
    }
    two((q) => {
      const x = s * 8.6 + q * 0.95, a = [x, y - HS, 12.2], b = [x, y, 2.2];
      const p = (t, h) => [x, a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t];
      k.rod(p(0, 1), p(1, 1), 0.05, GOLD).rod(p(0, 0.2), p(1, 0.2), 0.025, GOLD, 5);
      for (let i = 0; i <= 28; i++) i % 4 ? k.rod(p(i / 28, 0.1), p(i / 28, 1), 0.014, "#8a6a2c", 4) : k.box(...p(i / 28, 0), 0.09, 1.05, 0.09, DARK);
    });
  }
  // ── The books, all around, up and down.
  const door = (n) => (n >= 0 && n < 4 ? DOOR(n) : 0);
  for (let n = LOW; n <= TOP; n++) {
    const y = n * HS;
    for (let i = 0; i < 14; i++) {
      const z = -Z + (i + 0.5) * W;
      for (const s of [-1, 1]) if (!(door(n) == s && Math.abs(z - DOOR_Z) < 0.1)) list.push([s * (X - 0.02), y, z, (-s * Math.PI) / 2, (r() * 3) | 0]);
    }
    for (let i = 0; i < 10; i++) {
      const x = -X + (i + 0.5) * W;
      if (!(n == 0 && Math.abs(x) < 2)) list.push([x, y, Z - 0.02, Math.PI, (r() * 3) | 0]);
      if (n < 0 || n > 2 || Math.abs(x) > 7.6) list.push([x, y, -Z + 0.02, 0, (r() * 3) | 0]);
    }
  }
  // The storeys nobody has ever climbed to.
  const ring = new Kit(), thin = new Kit();
  for (const [q, p] of [[ring, false], [thin, true]]) two((s) => {
    q.box(s * 11.05, 0, 0, 1.3, 0.015, 34, BLUE, { skip: "u" }).box(0, 0, s * 16.05, 19, 0.015, 1.3, BLUE, { skip: "u" });
    coffers(q, s * 11.05, -0.47, 0, 2.9, 35, p);
    coffers(q, 0, -0.47, s * 16.05, 19.2, 2.9, p);
    if (p) q.box(s * 11.05, -0.32, 0, 2.9, 0.32, 35, WALNUT).box(s * IN, -0.4, 0, 0.12, 0.5, 35, GOLD).box(s * IN, 0.6, 0, 0.08, 0.36, 35, GOLD).box(0, -0.32, s * 16.05, 19.2, 0.32, 2.9, WALNUT).box(0, -0.4, s * 14.6, 19.2, 0.5, 0.12, GOLD).box(0, 0.6, s * 14.6, 19.2, 0.36, 0.08, GOLD);
  });
  two((s) => ring.box(s * 11.05, -0.32, 0, 2.9, 0.32, 35, WALNUT).box(s * IN, -0.4, 0, 0.12, 0.5, 35, GOLD).box(s * IN, 0.88, 0, 0.08, 0.08, 35, GOLD).box(0, -0.32, s * 16.05, 19.2, 0.32, 2.9, WALNUT).box(0, -0.4, s * 14.6, 19.2, 0.5, 0.12, GOLD).box(0, 0.88, s * 14.6, 19.2, 0.08, 0.08, GOLD));
  for (let i = -14; i <= 14; i++) two((s) => {
    ring.box(s * IN, 0, i, 0.05, 0.9, 0.05, DARK, { skip: "ut" });
    if (Math.abs(i) < 9) ring.box(i * 1.1, 0, s * 14.6, 0.05, 0.9, 0.05, DARK, { skip: "ut" });
  });
  const wood = misty(new T.MeshLambertMaterial({ vertexColors: true })),
    many = (geo, at) => {
      const m = new T.InstancedMesh(geo, wood, at.length);
      at.forEach(([n, z = 0], i) => m.setMatrixAt(i, new T.Matrix4().makeTranslation(0, n * HS, z)));
      m.frustumCulled = false;
      G.add(m);
    },
    all = [];
  for (let n = LOW; n <= TOP; n++) if (n < 0 || n > 3) all.push([n]);
  many(ring.geo(), all.filter(([n]) => n > -5 && n < 9));
  many(thin.geo(), all.filter(([n]) => n <= -5 || n >= 9));
  // Footbridges up there and down there, never twice in the same place.
  const span = new Kit();
  span.box(0, -0.3, 0, 19.2, 0.3, 1.5, WALNUT).box(0, 0, 0, 19.2, 0.015, 0.8, BLUE, { skip: "u" });
  coffers(span, 0, -0.45, 0, 19.2, 1.5, true);
  two((s) => {
    span.box(0, 0.86, s * 0.75, 19.2, 0.09, 0.09, GOLD).box(0, -0.36, s * 0.75, 19.2, 0.4, 0.08, GOLD);
    for (let i = -9; i <= 9; i++) span.box(i, 0, s * 0.75, 0.05, 0.86, 0.05, DARK, { skip: "ut" });
  });
  many(span.geo(), all.filter(([n]) => n % 3).map(([n]) => [n, [-9, 5, -2, 10, -6, 1.5, 8, -11, 3.5][(((n * 5) % 9) + 9) % 9]]));
  // Cornices and pillars, where bookcases meet the floor above.
  for (let n = -1; n < 5; n++) {
    const y = n * HS + H;
    two((s) => k.box(s * (X - 0.1), y, 0, 0.7, HS - H - 0.3, 35, DARK).box(0, y, s * (Z - 0.1), 25, HS - H - 0.3, 0.7, DARK));
  }
  two((s) => two((q) => {
    for (let n = 0; n < 4; n++) {
      const y = n * HS;
      k.box(s * (X - 0.35), y, q * (Z - 0.35), 0.8, HS, 0.8, DARK);
    }
    // Storey by storey: the mist is worked out at both ends of each.
    for (let n = LOW; n < TOP; n++) k.tube(s * IN, n * HS, q * 14.6, 0.2, 0.2, HS, "#6a4420", n < -2 || n > 6 ? 5 : 10);
    for (let n = -1; n < 6; n++) k.tube(s * IN, n * HS + HS - 0.85, q * 14.6, 0.2, 0.36, 0.4, GOLD, 10);
  }));
  // ── The doors to the labyrinth, one a storey: an arch, a corridor that never ends.
  for (let n = 0; n < 4; n++) {
    const s = DOOR(n), y = n * HS, x = s * (X - 0.3);
    two((q) => k.box(x, y, DOOR_Z + q * 1.12, 0.6, 3.5, 0.24, GOLD));
    k.add(new T.TorusGeometry(1.12, 0.15, 10, 28, Math.PI), new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, y + 3.45, DOOR_Z), GOLD);
    k.box(s * (X + 6), y - 0.1, DOOR_Z, 12.4, 0.1, 2.4, WALNUT, { skip: "u" });
    for (let i = 0; i < 5; i++) two((q) => list.push([s * (X + 1.1 + i * W), y, DOOR_Z + q * 1.42, q < 0 ? 0 : Math.PI, i % 3]));
    const g = new T.Mesh(new T.PlaneGeometry(2.4, 4.6), new T.MeshBasicMaterial({ color: lin("#ffb45a"), fog: false }));
    g.position.set(s * (X + 12.6), y + 2.3, DOOR_Z);
    g.rotation.y = (-s * Math.PI) / 2;
    G.add(g);
  }
  // ── The way in: two leaves, the bear above them.
  k.box(0, 0, Z - 0.35, 5, 4.6, 0.3, DARK);
  two((s) => {
    k.box(s * 1.05, 0, Z - 0.55, 1.95, 3.6, 0.14, "#1f3f8c").box(s * 1.05, 0.3, Z - 0.63, 1.5, 1.2, 0.06, BLUE).box(s * 1.05, 1.8, Z - 0.63, 1.5, 1.5, 0.06, BLUE).ball(s * 0.25, 1.65, Z - 0.7, 0.08, GOLD).box(s * 2.25, 0, Z - 0.6, 0.35, 4.2, 0.4, GOLD);
  });
  k.box(0, 3.75, Z - 0.6, 4.9, 0.4, 0.4, GOLD);
  // ── To read: a long table, its lamps, its open books; a globe; ladders.
  k.box(9.8, 0.78, 8.3, 1.9, 0.09, 6.2, "#6b3d1c");
  two((s) => two((q) => k.tube(9.8 + s * 0.8, 0, 8.3 + q * 2.8, 0.05, 0.09, 0.78, DARK)));
  k.box(9.8, 0.871, 8.3, 1.5, 0.006, 5.8, "#1d4a38", { skip: "u" });
  for (const z of [6.3, 8.3, 10.3]) {
    k.tube(9.8, 0.87, z, 0.14, 0.1, 0.05, GOLD).rod([9.8, 0.9, z], [9.8, 1.3, z], 0.02, GOLD).ball(9.8, 1.32, z, 0.2, "#2f9e6b", 0.8, 0.5, 1.6);
    two((s) => {
      k.box(9.8 + s * 1.45, 0.42, z, 0.6, 0.08, 0.6, "#2550a4").box(9.8 + s * 1.72, 0.5, z, 0.08, 0.75, 0.6, DARK);
      two((q) => two((u) => k.box(9.8 + s * 1.45 + q * 0.24, 0, z + u * 0.24, 0.05, 0.42, 0.05, DARK)));
      two((q) => k.box(9.8 + s * 0.5 + q * 0.12, 0.88, z + 0.35, 0.24, 0.03, 0.34, "#f3e8cc", { tilt: q * 0.12 }));
    });
  }
  k.tube(-10.6, 0, -12, 0.35, 0.12, 0.5, DARK).ball(-10.6, 1.15, -12, 0.55, "#2f66a8", 1, 1, 1, 20);
  k.add(new T.TorusGeometry(0.64, 0.035, 8, 30), new T.Matrix4().makeRotationZ(0.4).setPosition(-10.6, 1.15, -12), GOLD);
  for (const [a, b, q] of [[0.4, 0.3, 0.3], [2, 0.1, 0.36], [3.6, -0.3, 0.25], [5, 0.4, 0.28], [1.2, -0.6, 0.22]]) k.ball(-10.6 + Math.cos(a) * Math.cos(b) * 0.36, 1.15 + Math.sin(b) * 0.36, -12 + Math.sin(a) * Math.cos(b) * 0.36, q * 0.9, "#4f9a5a", 1, 1, 1, 9);
  for (const [x, y, z, s] of [[-11.2, 0, 7, -1], [11.2, HS, -2.2, 1], [-11.2, HS * 2, 9, -1], [11.2, HS * 3, 4, 1]]) {
    two((q) => k.rod([x - s * 0.3, y, z + q * 0.3], [x + s * 0.75, y + 4.1, z + q * 0.3], 0.04, "#8a5a30", 6));
    for (let i = 1; i < 12; i++) k.rod([x - s * 0.3 + s * 1.05 * (i / 12), y + (i / 12) * 4.1, z - 0.3], [x - s * 0.3 + s * 1.05 * (i / 12), y + (i / 12) * 4.1, z + 0.3], 0.028, "#a8743e", 5);
  }
  const solid = new T.Mesh(k.geo(), wood),
    panes = new T.Mesh(glass.geo(), misty(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false })));
  panes.renderOrder = 2;
  G.add(solid, panes);
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d"), disc = (x, y, a, b = a) => {
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, 7);
    g.fill();
  };
  g.fillStyle = GOLD;
  disc(256, 256, 254);
  g.fillStyle = NAVY;
  disc(256, 256, 240);
  g.strokeStyle = GOLD;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(256, 256, 214, 0, 7);
  g.stroke();
  for (let i = 0; i < 32; i++) {
    g.save();
    g.translate(256, 256);
    g.rotate((i / 32) * Math.PI * 2);
    g.fillStyle = i % 2 ? GOLD : "#5b8be0";
    g.beginPath();
    g.moveTo(-8, -190);
    g.lineTo(0, -210);
    g.lineTo(8, -190);
    g.lineTo(0, -150);
    g.fill();
    g.restore();
  }
  g.fillStyle = GOLD;
  two((s) => disc(256 + s * 78, 178, 40));
  disc(256, 262, 112, 100);
  g.fillStyle = NAVY;
  two((s) => {
    disc(256 + s * 78, 178, 20);
    disc(256 + s * 42, 244, 13);
  });
  g.fillStyle = "#f3dc9a";
  disc(256, 298, 48, 38);
  g.fillStyle = NAVY;
  disc(256, 282, 22, 15);
  g.strokeStyle = NAVY;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(256, 296);
  g.lineTo(256, 312);
  g.moveTo(232, 312);
  g.quadraticCurveTo(256, 330, 280, 312);
  g.stroke();
  const tex = new T.CanvasTexture(c);
  tex.encoding = T.sRGBEncoding;
  tex.anisotropy = 8;
  const rug = new T.Mesh(new T.CircleGeometry(2.3, 48), new T.MeshLambertMaterial({ map: tex }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.04, 2.5);
  const seal = new T.Mesh(new T.CircleGeometry(0.95, 40), rug.material);
  seal.position.set(0, 5.0, Z - 0.62);
  seal.rotation.y = Math.PI;
  G.add(rug, seal);
  // The lamps, on every storey, until one can't tell them from stars.
  const L = [];
  for (let n = LOW; n <= TOP; n++) {
    for (let i = -6; i <= 6; i += 2) two((s) => L.push([s * (IN + 0.02), n * HS + 1.25, i * 2.3]));
    for (let i = -3; i <= 3; i += 2) L.push([i * 2.6, n * HS + 1.25, 14.58]);
  }
  for (const z of [6.3, 8.3, 10.3]) L.push([9.8, 1.2, z]);
  G.add(lamps(L.filter(([x, y, z]) => !well(x, z) || y > 1.3), 2.3, "#ffb04a"));
  G.userData.list = list;
  return G;
}
let glow;
export function lamps(at, size, col) {
  if (!glow) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, "#fff");
    q.addColorStop(0.12, "rgba(255,255,255,.95)");
    q.addColorStop(0.3, "rgba(255,255,255,.3)");
    q.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    glow = new T.CanvasTexture(c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at.flat(), 3));
  const p = new T.Points(g, new T.PointsMaterial({ map: glow, size, color: lin(col), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  p.frustumCulled = false;
  return p;
}
