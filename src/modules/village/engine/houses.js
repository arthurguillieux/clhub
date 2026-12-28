import { FRAMES, OUTSIDE, ROOF_COLORS, WALL_COLORS, doorRoom, roomAt, spanOf } from "../domain/house";
import { paneShift } from "../domain/panes";
import { upstairs } from "../domain/storey";
import { Batch, shade } from "./bricks";
import { pumpkin } from "./nature";

/** The material of each cladding, in the order of CLADDINGS. */
export const CLAD_MATERIAL = ["pl", "wv", "wh", "br", "st", "to"];

export const ST = 1.75;

export const footprint = (h) => (h.hr % 2 ? spanOf(h).reverse() : spanOf(h));

export const rects = (rs) => {
  let l = rs.map((a) => [a.x, a.y]);
  const o = [];
  while (l.length) {
    let b = null;
    const s = new Set(l.map(String));
    for (const [x, y] of l)
      for (let w = 1; w < 6; w++)
        for (let d = 1; d < 4; d++) {
          let ok = 1;
          for (let i = 0; i < w && ok; i++)
            for (let j = 0; j < d; j++)
              if (!s.has([x + i, y + j] + "")) {
                ok = 0;
                break;
              }
          if (ok && (!b || w * d > b.w * b.d)) b = { x, y, w, d };
        }
    o.push(b);
    l = l.filter(([x, y]) => x < b.x || y < b.y || x >= b.x + b.w || y >= b.y + b.d);
  }
  return o;
};

/** The window of a wall, in the room `a` it belongs to, and the front door next to it. */
function winB(b, st, z, m, h, door, lit, a, side) {
  const fc = FRAMES[h.fr],
    w = door ? (st == 2 ? 0.96 : 0.62) : [0.8, 1.4, 1.86][st],
    q = [0.85, 1.12, 1.42][st],
    o = [0.62, 0.42, 0.1][st],
    // Bay windows take the whole wall.
    off = st == 2 ? (door ? 0.5 : 0) : paneShift(a, side, w, !!door),
    x = off - w / 2;
  if (off != null) {
  b.box(x - 0.06, -0.02, z + o - 0.06, w + 0.12, 0.08, q + 0.12, fc, "m", 0.015);
  if (lit) b.pane(x, 0.075, z + o, w, q);
  else b.pane(x, 0.075, z + o, w, q, "gl", "#8fb8d4");
  const n = st == 2 ? (door ? 1 : 2) : st;
  for (let i = 1; i <= n; i++) b.box(x + (w * i) / (n + 1) - 0.02, 0.06, z + o, 0.04, 0.05, q, fc, "m", 0);
  if (!st) b.box(x, 0.06, z + o + q * 0.5, w, 0.05, 0.04, fc, "m", 0);
  if (st < 2) b.box(x - 0.1, 0, z + o - 0.12, w + 0.2, 0.16, 0.07, fc);
  if (lit) {
    b.halo(x + w / 2, 0.25, z + o + q * 0.5, st == 2 ? 2.6 : 1.7, "#8a5420");
    if (z < 1) b.pool(x - 0.5, 0.05, 0.2, w + 1, 2.4, st == 2 ? "#e08a3a" : "#a8622a");
  }
  }
  if (door) {
    b.box(-0.86, -0.02, z, 0.74, 0.09, 1.42, fc, "m", 0.015)
      .box(-0.8, 0.03, z + 0.02, 0.62, 0.07, 1.34, h.fr == 1 ? "#c08a55" : ROOF_COLORS[(h.roof + 1) % 5], "wv", 0.02)
      .sph(-0.28, 0.13, z + 0.68, 0.035, "#ffd76a", "me")
      .pane(-0.66, 0.105, z + 0.85, 0.34, 0.32, lit ? "wi" : "gl", lit ? "#ffffff" : "#8fb8d4")
      .box(-1, 0, -0.02, 1.02, 0.98, 0.12, "#b9b2a6", "st")
      .box(-0.98, 0, z + 1.5, 1, 0.45, 0.07, h.fr == 1 ? "#232226" : fc)
      .sph(-1, 0.12, z + 1.05, 0.06, "#ffe3a0", "on")
      .halo(-1, 0.2, z + 1.05, 1.5, "#b8782c");
    if (h.lights && m.dec == "noel") {
      b.tor(-0.49, 0.14, z + 1, 0.19, 0.055, "#2f7a4a", 0);
      for (let i = 0; i < 7; i++)
        b.sph(
          -0.49 + Math.cos(i * 0.9) * 0.19,
          0.19,
          z + 1 + Math.sin(i * 0.9) * 0.19,
          0.028,
          i % 2 ? "#e8404d" : "#ffd23a",
          i % 2 ? "tw" : "tw2",
          1,
          1,
          1,
          6,
        );
    }
    if (m.dec == "hall") pumpkin(b, -1.02, 0.75, 0.8);
  }
}

function roofB(b, q, h, m, Z, main, lights, mn) {
  const c = ROOF_COLORS[h.roof],
    e = 0.26,
    sn = m.snow,
    k = CLAD_MATERIAL[h.clad],
    w = WALL_COLORS[h.wall];
  let { x, y, w: W, d: D } = q;
  x *= OUTSIDE;
  y *= OUTSIDE;
  W *= OUTSIDE;
  D *= OUTSIDE;
  const ax = main ? W >= D : !q.v;
  if (!main && h.sh == 0) {
    if (q.v > 0) {
      y -= OUTSIDE / 2;
      D += OUTSIDE / 2;
    } else if (q.v < 0) D += OUTSIDE / 2;
  }
  // A wing stops where it meets the main roof: any further, and it would stick out on the other side.
  const [from, to] = [!main && q.v > 0 ? 0 : e, !main && q.v < 0 ? 0 : e];
  const eave = (z, o) => {
    if (!lights) return;
    const n = Math.round(W * 2.6),
      l = Math.round(D * 2.6);
    for (let i = 0; i <= n; i++) b.bulb(x - o + ((W + 2 * o) * i) / n, y + D + o + 0.03, z - 0.07 - Math.sin((i / n) * Math.PI * W) ** 2 * 0.09, i);
    for (let i = 1; i < l; i++)
      b.bulb(x + W + o + 0.03, y + D + o - ((D + 2 * o) * i) / l, z - 0.07 - Math.sin((i / l) * Math.PI * D) ** 2 * 0.09, i);
  };
  if (h.sh == 1) {
    const s = h.win == 2 ? 0.5 : 0.14;
    b.box(x - 0.14, y - 0.14, Z, W + 0.28, D + 0.14 + s, 0.17, c, "m", 0.03).box(
      x - 0.02,
      y - 0.02,
      Z + 0.17,
      W + 0.04,
      D + 0.04 + s - 0.1,
      sn ? 0.13 : 0.03,
      sn ? "#ffffff" : shade(c, 1.25),
      sn ? "sn" : "m",
      0.06,
    );
    eave(Z + 0.02, h.win == 2 ? 0.36 : 0.14);
    if (main) {
      b.box(x + W - 1.3, y + 0.4, Z + 0.17, 0.6, 0.6, 0.45, "#8a93a8", "me").cyl(x + 0.7, y + 0.6, Z + 0.17, 0.09, 0.09, 0.6, "#55596a", "me");
    }
    return;
  }
  if (h.sh == 2) {
    const H = Math.min(W, D) * 0.42,
      i = Math.min(W, D) / 2,
      a = [x - e, y - e, Z],
      f = [x + W + e, y - e, Z],
      g = [x + W + e, y + D + e, Z],
      j = [x - e, y + D + e, Z],
      r1 = W >= D ? [x + i, y + D / 2, Z + H] : [x + W / 2, y + i, Z + H],
      r2 = W >= D ? [x + W - i, y + D / 2, Z + H] : [x + W / 2, y + D - i, Z + H];
    const faces =
      W >= D
        ? [
            [j, g, r2, r1],
            [f, a, r1, r2],
            [a, j, r1],
            [g, f, r2],
          ]
        : [
            [g, f, r1, r2],
            [a, j, r2, r1],
            [f, a, r1],
            [j, g, r2],
          ];
    faces.forEach((p) => {
      b.poly(p, c, "ti");
      if (sn) {
        const u = 0.17,
          t = p.slice(2),
          lo = [0, 1].map((n) => {
            const z = t.length == 1 ? t[0] : t[1 - n];
            return p[n].map((v, k) => v + (z[k] - v) * u);
          });
        b.slab(
          [lo[0], lo[1], ...t].map((v) => [v[0], v[1], v[2] + 0.09]),
          0.08,
          "#ffffff",
          "sn",
        );
      }
    });
    b.box(x - e, y - e, Z - 0.09, W + 2 * e, D + 2 * e, 0.09, FRAMES[h.fr], "m", 0.02);
    eave(Z, e);
    return;
  }
  const s = (u, v, z) => (ax ? [x + u, y + v, z] : [x + v, y + u, z]),
    L = ax ? W : D,
    S = ax ? D : W,
    k2 = (p, q2) => {
      b.slab(p, 0.13, c, "ti", shade(c, 0.75));
      if (sn) b.slab(q2, 0.1, "#ffffff", "sn");
    };
  if (h.sh == 3) {
    const H = S * 0.34,
      f = (t) => Z + 0.02 + H * (1 - t),
      meets = !main && q.v > 0 ? mn.d * OUTSIDE - 0.05 : 0;
    const P1 = (o, l) => {
      const a = S + e - o,
        z = (v) => f(v / S) + l;
      const [p, r] = [-from + (from && o / 3), L + to - (to && o / 3)],
        // Both slopes are the same: the wing is cut askew, where the main roof rises to it, or it would float above.
        cut = (v) => (meets ? -Math.min(meets, S - v + 0.02) : p);
      return [s(cut(a), a, z(a)), s(r, a, z(a)), s(r, -e, z(-e)), s(cut(-e), -e, z(-e))];
    };
    k2(P1(0, 0.12), P1(0.3, 0.22));
    for (const u of [0, L]) b.poly([s(u, 0, Z), s(u, S, Z), s(u, 0, Z + H)], w, k);
    b.poly([s(0, 0, Z), s(L, 0, Z), s(L, 0, Z + H), s(0, 0, Z + H)], w, k);
    // Its high wall goes on up to there.
    if (meets) b.poly([s(0, 0, Z), s(0, 0, Z + H), s(-Math.min(S, meets), 0, Z + H), s(-Math.min(S, meets), 0, Z + 0.34 * Math.min(S, meets))], w, k);
    eave(Z, e);
    return;
  }
  const H = S * 0.46,
    g = H / (S / 2);
  for (const d of [0, 1]) {
    const v = (t) => (d ? S - t : t),
      P1 = (o, l) => {
        const t = -e + o;
        return [
          s(-from + (from && o / 3), v(t), Z + g * t + l),
          s(L + to - (to && o / 3), v(t), Z + g * t + l),
          s(L + to - (to && o / 3), S / 2, Z + H + l),
          s(-from + (from && o / 3), S / 2, Z + H + l),
        ];
      };
    k2(P1(0, 0.12), P1(0.3, 0.22));
  }
  for (const u of [0, L]) b.poly([s(u, 0, Z), s(u, S, Z), s(u, S / 2, Z + H)], w, k);
  if (ax) eave(Z - 0.05, e);
  else eave(Z - 0.05, e);
}

export function buildHouse(b, h, m) {
  const k = CLAD_MATERIAL[h.clad],
    w = WALL_COLORS[h.wall],
    rs = rects(h.rooms),
    mn = rs[0],
    dr = doorRoom(h),
    li = h.lights && m.dec == "noel",
    B0 = 0.1;
  rs.forEach((q, n) => {
    if (n) q.v = q.y >= mn.y + mn.d ? 1 : q.y + q.d <= mn.y ? -1 : 0;
    const lv = !n && h.lv == 2 ? 2 : 1,
      Z = B0 + ST * lv;
    b.box(q.x * OUTSIDE - 0.08, q.y * OUTSIDE - 0.08, 0, q.w * OUTSIDE + 0.16, q.d * OUTSIDE + 0.16, 0.13, "#a8a196", "st", 0.02).box(
      q.x * OUTSIDE,
      q.y * OUTSIDE,
      B0,
      q.w * OUTSIDE,
      q.d * OUTSIDE,
      ST * lv,
      w,
      k,
      0.03,
    );
    if (k != "st" && k != "to")
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        b.box(
          q.x * OUTSIDE + x * q.w * OUTSIDE - 0.05,
          q.y * OUTSIDE + y * q.d * OUTSIDE - 0.05,
          B0,
          0.1,
          0.1,
          ST * lv,
          h.wall == 1 ? "#262326" : FRAMES[h.fr],
          "m",
          0.02,
        );
    roofB(b, q, h, m, Z, !n, li, mn);
  });
  const inM = (a) => a.x >= mn.x && a.y >= mn.y && a.x < mn.x + mn.w && a.y < mn.y + mn.d;
  const top = upstairs(h);
  h.rooms.forEach((a) => {
    const X = a.x * OUTSIDE,
      V = a.y * OUTSIDE;
    [
      [X + 1, V + OUTSIDE, 0, 0, 1],
      [X, V + 1, 1, -1, 0],
      [X + 1, V, 2, 0, -1],
      [X + OUTSIDE, V + 1, 3, 1, 0],
    ].forEach(([x, y, r, dx, dy]) => {
      const s = r == 0 ? h.win : h.win == 1 ? 1 : 0;
      if (!roomAt(h, a.x + dx, a.y + dy)) b.at(x, y, 0, r, 1, () => winB(b, s, B0, m, h, a == dr && r == 0, m.lit, a, "swne"[r]));
      if (h.lv == 2 && inM(a) && !(roomAt(h, a.x + dx, a.y + dy) && inM(roomAt(h, a.x + dx, a.y + dy))))
        b.at(x, y, 0, r, 1, () => winB(b, Math.min(s, 1), B0 + ST, m, h, 0, m.lit, (top && roomAt(top, a.x, a.y)) ?? {}, "swne"[r]));
    });
  });
  if (h.sh != 1) {
    const Z = B0 + ST * (h.lv == 2 ? 2 : 1);
    b.box(mn.x * OUTSIDE + 0.45, mn.y * OUTSIDE + 0.35, Z, 0.46, 0.46, Math.min(mn.w, mn.d) * OUTSIDE * 0.46 + 0.42, "#9a5b4a", "br", 0.02).box(
      mn.x * OUTSIDE + 0.39,
      mn.y * OUTSIDE + 0.29,
      Z + Math.min(mn.w, mn.d) * OUTSIDE * 0.46 + 0.42,
      0.58,
      0.58,
      0.09,
      m.snow ? "#ffffff" : "#6d5a50",
    );
  }
}

export const houseModel = (h, m) => {
  const b = new Batch(),
    [w, d] = spanOf(h),
    [W, D] = footprint(h);
  b.at(W / 2, D / 2, 0.08, h.hr, 1, () => b.at(-w / 2, -d / 2, 0, 0, 1, () => buildHouse(b, h, m)));
  return b.group();
};
