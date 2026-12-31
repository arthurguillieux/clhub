import * as T from "three";
import { DEEP, H, Kit, W, lin, misty, shown } from "./books";
import { coffers, lamps } from "./bookhall";
/** The labyrinth: towers of books in every direction, footbridges, flights, and here and there a golden door. It is worked out as one walks: it has no end. */
export const C = 9;
const GOLD = "#b98a34", WALNUT = "#4a2913", DARK = "#2c170b", two = (f) => (f(-1), f(1));
const toss = (a, b, c, s) => {
  let h = (a * 374761393 + b * 668265263 + c * 1274126177 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) % 100000) / 100000;
};
const odd = (n) => ((n % 2) + 2) % 2;
/** What links a crossing to the next: 0 nothing, 1 a footbridge, 2 a flight up. `d`: 0 along x, 1 along z. */
const raw = (i, j, k, d) => (d || odd(i + j)) && toss(i, j, k, 3 + d) < 0.24;
const flight = (i, j, k, d) => raw(i, j, k, d) && !raw(i, j, k - 1, d);
export const link = (i, j, k, d) => (flight(i, j, k, d) ? 2 : flight(i, j, k - 1, d) ? 0 : (!d && !odd(i + j)) || toss(i, j, k, 9 + d) < 0.36 ? 1 : 0);
const tower = (i, j) => toss(i, j, 0, 21) > 0.13 || (Math.abs(i) < 2 && Math.abs(j) < 2);
/** The free sides of a crossing, and the door that stands there if it has one: 0 +x, 1 +z, 2 -x, 3 -z. */
export function doorAt(i, j, k) {
  if (!(i == 0 && j == 0 && k == 0) && toss(i, j, k, 33) > 0.17) return null;
  const taken = [link(i, j, k, 0) || flight(i, j, k - 1, 0), link(i, j, k, 1) || flight(i, j, k - 1, 1), link(i - 1, j, k, 0) || flight(i - 1, j, k - 1, 0), link(i, j - 1, k, 1) || flight(i, j - 1, k - 1, 1)],
    free = [0, 1, 2, 3].filter((q) => !taken[q]);
  return free.length ? free[(toss(i, j, k, 34) * free.length) | 0] : null;
}
export const SIDE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const P = 1.55, B = 0.85;
/** How high the floor is there, close to `y`; null over the void. */
export function ground(x, z, y) {
  let best = null;
  const see = (h) => { if (Math.abs(h - y) < 0.8 && (best == null || Math.abs(h - y) < Math.abs(best - y))) best = h; };
  const i = Math.round(x / C), j = Math.round(z / C), k0 = Math.round(y / H), i0 = Math.floor(x / C), j0 = Math.floor(z / C);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    if (Math.abs(x - i * C) < P && Math.abs(z - j * C) < P) see(k * H);
    if (Math.abs(z - j * C) < B - 0.25) {
      const l = link(i0, j, k, 0), t = Math.max(0, Math.min(1, (x - i0 * C - 1.4) / (C - 2.8)));
      if (l) see(k * H + (l == 2 ? t * H : 0));
    }
    if (Math.abs(x - i * C) < B - 0.25) {
      const l = link(i, j0, k, 1), t = Math.max(0, Math.min(1, (z - j0 * C - 1.4) / (C - 2.8)));
      if (l) see(k * H + (l == 2 ? t * H : 0));
    }
  }
  return best;
}
/** Is that point inside the books? */
export const inBooks = (x, z) => {
  const i = Math.floor(x / C), j = Math.floor(z / C), u = Math.abs(x / C - i - 0.5) * C, v = Math.abs(z / C - j - 0.5) * C;
  return u < 2.75 && v < 2.75 && tower(i, j);
};
const VIEWS = 4;
/** What shines in a door: white in its heart, gold at its edges. */
let shine;
export function light() {
  if (!shine) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d"), q = g.createRadialGradient(32, 34, 4, 32, 32, 46);
    q.addColorStop(0, "#fffbe8");
    q.addColorStop(0.45, "#ffdf92");
    q.addColorStop(1, "#f29a35");
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    shine = new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, fog: false, toneMapped: false });
  }
  return shine;
}
export function maze(views) {
  const G = new T.Group(), mat = misty(new T.MeshLambertMaterial({ vertexColors: true }));
  const kit = (f) => {
    const k = new Kit();
    f(k);
    return k.geo();
  }, long = C - 2 * P + 0.1;
  const rail = (k, z, x0, x1, y0 = 0, y1 = 0, n = 6) => {
    const at = (t, h) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + h, z];
    k.rod(at(0, 0.92), at(1, 0.92), 0.045, GOLD, 6).rod(at(0, 0.45), at(1, 0.45), 0.018, "#8a6a2c", 4);
    for (let i = 0; i <= n; i++) k.box(...at(i / n, 0), 0.05, 0.92, 0.05, DARK, { skip: "ut" });
  };
  const make = (g, n, m = mat, dyed = false) => {
    const q = new T.InstancedMesh(g, m, n);
    q.frustumCulled = false;
    if (dyed) q.setColorAt(0, new T.Color(1, 1, 1));
    q.count = 0;
    G.add(q);
    return q;
  };
  const node = make(kit((k) => {
    k.box(0, -0.25, 0, P * 2 + 0.3, 0.25, P * 2 + 0.3, WALNUT).box(0, -0.32, 0, P * 2 + 0.42, 0.16, P * 2 + 0.42, GOLD).box(0, 0, 0, 2, 0.012, 2, "#24489a", { skip: "u", ry: Math.PI / 4 });
    coffers(k, 0, -0.47, 0, P * 2 + 0.3, P * 2 + 0.3);
    k.box(0, 0.004, 0, 1.2, 0.014, 1.2, GOLD, { skip: "u" }).box(0, 0.008, 0, 1.08, 0.016, 1.08, "#142a62", { skip: "u" });
    two((a) => two((b) => {
      k.box(a * 1.62, 0, b * 1.62, 0.16, 1.25, 0.16, DARK).ball(a * 1.62, 1.36, b * 1.62, 0.13, "#ffe2a0", 1, 1, 1, 8);
    }));
  }), 1200);
  const bridge = make(kit((k) => {
    coffers(k, 0, -0.3, 0, long, B * 2);
    k.box(0, -0.16, 0, long, 0.16, B * 2, WALNUT).box(0, 0, 0, long, 0.012, 0.8, "#24489a", { skip: "u" });
    two((s) => rail(k, s * B, -long / 2, long / 2));
  }), 1500);
  const stairs = make(kit((k) => {
    const n = 18;
    for (let i = 0; i < n; i++) k.box(-long / 2 + ((i + 0.5) / n) * long, ((i + 1) / n) * H - 0.3, 0, long / n + 0.02, 0.3, B * 2, WALNUT).box(-long / 2 + ((i + 0.5) / n) * long, ((i + 1) / n) * H, 0, long / n, 0.012, 0.8, "#24489a", { skip: "u" });
    two((s) => rail(k, s * B, -long / 2, long / 2, 0, H, 9));
  }), 700);
  // Farther away, what one can't make out isn't there: neither rounds, nor coffers, nor every baluster.
  const farNode = make(kit((k) => {
    k.box(0, -0.32, 0, P * 2 + 0.4, 0.32, P * 2 + 0.4, WALNUT).box(0, 0, 0, 1.6, 0.012, 1.6, "#24489a", { skip: "u", ry: Math.PI / 4 });
    k.box(0, -0.33, 0, 2.6, 0.01, 2.6, GOLD, { skip: "tbfrl" }).box(0, -0.34, 0, 2.3, 0.01, 2.3, "#2d54d0", { skip: "tbfrl" });
    two((a) => two((b) => k.box(a * 1.62, 0, b * 1.62, 0.16, 1.4, 0.16, DARK, { skip: "u" })));
  }), 1200);
  const farBridge = make(kit((k) => {
    k.box(0, -0.2, 0, long, 0.2, B * 2, WALNUT).box(0, 0, 0, long, 0.012, 0.8, "#24489a", { skip: "bfrlu" });
    two((s) => k.box(0, 0.88, s * B, long, 0.07, 0.07, GOLD, { skip: "rl" }));
  }), 1500);
  const farSide = make(new Kit().box(0, 0.88, 1.62, 3.24, 0.07, 0.07, GOLD, { skip: "rl" }).geo(), 3000);
  const side = make(kit((k) => rail(k, 1.62, -1.62, 1.62, 0, 0, 3)), 3000);
  // Threads of light and streaks of books, that run on for ever.
  const thread = make(new T.BoxGeometry(1, 1, 1), 1600, new T.MeshBasicMaterial({ color: "#ffffff" }), true);
  const doors = Array.from({ length: 10 }, () => {
    const g = new T.Group(), k = new Kit();
    two((q) => k.box(q * 0.85, 0, 0, 0.22, 2.5, 0.3, GOLD));
    k.add(new T.TorusGeometry(0.85, 0.13, 10, 26, Math.PI), new T.Matrix4().makeTranslation(0, 2.45, 0), GOLD);
    const s = new T.Shape();
    s.moveTo(-0.8, 0);
    s.lineTo(0.8, 0);
    s.lineTo(0.8, 2.45);
    s.absellipse(0, 2.45, 0.8, 0.8, 0, Math.PI);
    const sg = new T.ShapeGeometry(s, 20), sp = sg.attributes.position, uv = sg.attributes.uv;
    for (let i = 0; i < sp.count; i++) uv.setXY(i, sp.getX(i) / 1.6 + 0.5, sp.getY(i) / 3.25);
    const m = new T.Mesh(sg, light());
    g.add(new T.Mesh(k.geo(), mat), m);
    G.add(g);
    g.visible = false;
    return g;
  });
  const pics = views.map((t) => make(new T.PlaneGeometry(W * 0.76, 1.86), 60, new T.MeshBasicMaterial({ map: t })));
  let pts = null;
  const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), O = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0), col = new T.Color();
  const list = [];
  let was = "", seen = [];
  G.around = (x, y, z) => {
    const ci = Math.floor(x / C), cj = Math.floor(z / C), ck = Math.round(y / H), key = [ci, cj, ck].join();
    if (key == was) return false;
    was = key;
    list.length = 0;
    seen = [];
    const n = new Map(),
      put = (m, a, b, c, r = 0, s = O) => {
        const i = n.get(m) ?? 0;
        if (i >= m.instanceMatrix.count) return i;
        m.setMatrixAt(i, M.compose(V.set(a, b, c), Q.setFromAxisAngle(UP, r), s));
        n.set(m, i + 1);
        return i;
      },
      lights = [],
      S = new T.Vector3();
    for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 3; j <= cj + 3; j++) {
      const d = Math.max(Math.abs(i - ci), Math.abs(j - cj)), X = (i + 0.5) * C, Z = (j + 0.5) * C, T_ = tower(i, j);
      for (let k = ck - (d > 2 ? 5 : 8); T_ && k <= ck + (d > 2 ? 5 : 8); k++) for (let f = 0; f < 4; f++) {
        const [a, b] = SIDE[f], r = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][f];
        two((q) => {
          const px = X + a * (2.5 - DEEP / 2) + b * q * W * 0.5,
            pz = Z + b * (2.5 - DEEP / 2) - a * q * W * 0.5,
            h = toss(i * 4 + f, j * 2 + (q > 0), k, 40),
            open = h < 0.045 && Math.abs(k - ck) < 3;
          list.push([px, k * H, pz, r, open ? 3 : (h * 97 % 3) | 0]);
          if (open) {
            const v = (h * 9000 | 0) % VIEWS;
            put(pics[v], px - a * (DEEP / 2 - 0.05), k * H + 2.4, pz - b * (DEEP / 2 - 0.05), r);
            if (Math.abs(k - ck) < 2) seen.push([px + a * 0.9, k * H, pz + b * 0.9, v]);
          }
        });
      }
      // At the corners of the towers.
      if (T_) two((a) => two((b) => {
        const u = put(thread, X + a * 2.62, y, Z + b * 2.62, 0, S.set(0.028, 70, 0.028));
        thread.setColorAt(u, col.setRGB(1, 0.3, 0.05));
      }));
      for (let q = 0; q < 5; q++) {
        const h = toss(i, j, q, 50),
          v = toss(i, j, q, 51),
          w = toss(i, j, q, 52),
          along = q % 2,
          off = 1.66 + w * 0.22,
          py = (ck + (v - 0.5) * 7) * H,
          e = put(thread, along ? i * C + (h < 0.5 ? off : -off) : X, py, along ? Z : j * C + (h < 0.5 ? off : -off), 0, along ? S.set(0.04, q < 2 ? 0.035 : 0.05 + w * 0.3, C * 1.02) : S.set(C * 1.02, q < 2 ? 0.035 : 0.05 + w * 0.3, 0.04));
        thread.setColorAt(e, q < 2 ? col.setRGB(1, 0.36, 0.07) : col.copy(lin(["#24489a", "#7a1f2c", "#1f5a42", "#8a5a24"][(h * 40 | 0) % 4])).multiplyScalar(0.7));
      }
    }
    let nd = 0;
    for (const g of doors) g.visible = g.userData.on = false;
    for (let i = ci - 2; i <= ci + 3; i++) for (let j = cj - 2; j <= cj + 3; j++) for (let k = ck - 3; k <= ck + 3; k++) {
      const X = i * C, Y = k * H, Z = j * C;
      // From the middle of the four platforms around me.
      const far = Math.max(Math.abs(i - ci - 0.5), Math.abs(j - cj - 0.5)) > 1 || Math.abs(k - ck) > 1;
      put(far ? farNode : node, X, Y, Z);
      if (Math.abs(k - ck) < 3) two((a) => two((b) => lights.push([X + a * 1.62, Y + 1.36, Z + b * 1.62])));
      const lx = link(i, j, k, 0), lz = link(i, j, k, 1);
      if (lx) put(lx == 2 ? stairs : far ? farBridge : bridge, X + C / 2, Y, Z);
      if (lz) put(lz == 2 ? stairs : far ? farBridge : bridge, X, Y, Z + C / 2, -Math.PI / 2);
      const taken = [lx || flight(i, j, k - 1, 0), lz || flight(i, j, k - 1, 1), link(i - 1, j, k, 0) || flight(i - 1, j, k - 1, 0), link(i, j - 1, k, 1) || flight(i, j - 1, k - 1, 1)],
        d = doorAt(i, j, k);
      // Arriving by a flight, from below or going down: that side is open too.
      for (let q = 0; q < 4; q++) if (!taken[q]) put(far ? farSide : side, X, Y, Z, [Math.PI / 2, 0, -Math.PI / 2, Math.PI][q]);
      if (d != null && nd < doors.length && Math.abs(k - ck) < 2) {
        const g = doors[nd++];
        g.visible = g.userData.on = true;
        g.position.set(X + SIDE[d][0] * 1.3, Y, Z + SIDE[d][1] * 1.3);
        g.rotation.y = [-Math.PI / 2, Math.PI, Math.PI / 2, 0][d];
      }
    }
    G.traverse((m) => {
      if (m.isInstancedMesh) shown(m, n.get(m) ?? 0);
    });
    // As many every time: they are moved. Made anew, they would stop the picture while the card gets to know them.
    if (pts) {
      const p = pts.geometry.attributes.position;
      lights.forEach((q, i) => p.setXYZ(i, ...q));
      p.needsUpdate = true;
    } else G.add(pts = lamps(lights, 1.5, "#ffb04a"));
    return true;
  };
  /** A door seen from behind, close by, would hide everything. */
  G.behind = (e) => {
    for (const g of doors) if (g.userData.on) {
      const x = e.x - g.position.x, z = e.z - g.position.z;
      g.visible = !(Math.hypot(x, z) < 8 && Math.abs(e.y - g.position.y - 1.5) < 4 && x * Math.sin(g.rotation.y) + z * Math.cos(g.rotation.y) < 0.35);
    }
  };
  G.list = list;
  G.views = () => seen;
  return G;
}
