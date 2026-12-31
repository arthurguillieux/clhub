import * as T from "three";
import { Batch, shade } from "./bricks";
import { EX, EZ, KINDS, lock, muzzle, placed, rgb, tinted, tufts } from "./muzzle";

/** The capuchin: a gentleman of the Renaissance, in velvet and satin. What he wears is chosen among the parts of his look (domain/look.ts). */
const { min, max, hypot, abs, cos, sin, PI } = Math;
const two = (f) => (f(-1), f(1));
const LACE = "#f6eddb",
  GOLD = "#d9a53c",
  FURS = ["#5f3a24", "#7a4e2f", "#4c2d1b"];
/** Velvet, satin, the doublet under it, its slashes: as in CAPE_COLORS. */
const DYES = [
  { velvet: "#3a0f22", satin: "#5c0f26", doublet: "#4a0d26", slash: "#8e2f4e", hose: "#2c1420", hat: "#1d1119", plume: "#8f2b4c" },
  { velvet: "#2b1638", satin: "#451650", doublet: "#3a1547", slash: "#7d4f9a", hose: "#231530", hat: "#1a1122", plume: "#7a4699" },
  { velvet: "#2a1230", satin: "#5e122f", doublet: "#33133d", slash: "#93304f", hose: "#21122a", hat: "#170f1c", plume: "#efe3d2" },
];

/** A cloth, a hat, a sleeve: any surface, by its two directions. `col`: a colour, or one for each (u, v). `shut`: its two sides meet. */
function sheet(b, f, nu, nv, col, k = "m", shut = false) {
  const at = [],
    idx = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y, z] = f(i / nu, j / nv);
      at.push(x, z, y);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        c = a + nu + 1;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal.array;
  if (shut)
    for (let j = 0; j <= nv; j++) {
      const [a, c] = [j * (nu + 1) * 3, (j * (nu + 1) + nu) * 3],
        q = [0, 1, 2].map((i) => n[a + i] + n[c + i]),
        l = hypot(...q) || 1;
      q.forEach((v, i) => (n[a + i] = n[c + i] = v / l));
    }
  g = g.toNonIndexed();
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (typeof col == "string") return b.geo(g, new T.Matrix4(), col, k);
  // Each facet of one colour: a slash is a slash, not a stain.
  tinted(b, g, new T.Matrix4(), k, (i) => {
    const q = Math.floor(i / 6);
    return rgb(col(((q % nu) + 0.5) / nu, (Math.floor(q / nu) + 0.5) / nv));
  });
}

/** The great soft beret of black velvet, pulled over one ear; its jewel, its plume. */
function beret(b, z, col, plume) {
  const r = 0.35;
  b.mat(placed(0, -0.035, z, -0.16, 0, -0.2), () => {
    sheet(
      b,
      (u, v) => {
        const a = u * PI * 2,
          fold = 1 + 0.035 * sin(a * 7 + 1) * sin(v * PI) + 0.025 * sin(a * 11 + v * 5) * sin(v * PI),
          out = v < 0.5 ? 0.236 + (r - 0.236) * sin(v * PI) ** 0.8 : r * max(0, cos((v - 0.5) * PI)) ** 0.75,
          h = v < 0.5 ? 0.17 * v : 0.085 + 0.075 * sin((v - 0.5) * PI),
          side = max(0, cos(a));
        return [cos(a) * out * fold * (1 + side * 0.14), sin(a) * out * fold * 0.98, h - side * (out / r) ** 2 * 0.075 + 0.012 * sin(a * 7 + 1) * sin(v * PI)];
      },
      36,
      10,
      col,
      "m",
      true,
    );
    b.tor(0, 0, 0, 0.238, 0.021, shade(col, 0.72), PI / 2, "m");
    const j = [-0.13, 0.232, 0.014];
    b.sph(...j, 0.034, GOLD, "me", 1, 0.55, 1, 12).sph(j[0], j[1] + 0.017, j[2], 0.02, "#7d1a54", "gl", 1, 0.6, 1, 10);
    for (let i = 0; i < 8; i++) b.sph(j[0] + sin(i * 0.785) * 0.034, j[1] + 0.006, j[2] + cos(i * 0.785) * 0.034, 0.007, "#fff3d8", "gl", 1, 1, 1, 5);
    if (!plume) return;
    let last = null;
    for (let i = 0; i <= 20; i++) {
      const t = i / 20,
        q = [j[0] - 0.02 - t * 0.34, j[1] - t * 0.36, j[2] + 0.03 + sin(t * 2.5) * 0.16],
        w = sin(min(1, t * 1.15) * PI) ** 0.7 * 0.075 + 0.006;
      if (last) b.rod(last, q, 0.0055, shade(plume, 0.7), "m", 4);
      two((s) => b.rod(q, [q[0] - 0.05, q[1] - 0.05 + s * w * 0.35, q[2] + s * w - 0.012], 0.0135, shade(plume, i % 2 ? 1.04 : 0.97), "m", 4));
      last = q;
    }
  });
}

function doublet(b, D) {
  const R = [0.205, 0.17, 0.2, 0.21, 0.15];
  const waist = (v) => {
    const i = min(3, Math.floor(v * 4)),
      t = v * 4 - i;
    return R[i] + (R[i + 1] - R[i]) * t * t * (3 - 2 * t);
  };
  sheet(b, (u, v) => [cos(u * PI * 2) * waist(v), sin(u * PI * 2) * waist(v) * 0.86, 0.38 + v * 0.42], 36, 12, (u, v) => (v > 0.2 && v < 0.85 && Math.floor(u * 24) % 3 == 1 && abs(u - 0.25) > 0.07 ? D.slash : D.doublet), "m", true);
  for (let i = 0; i < 5; i++) b.sph(0, 0.176 + sin(i * 0.8) * 0.004, 0.47 + i * 0.062, 0.0135, GOLD, "me", 1, 0.7, 1, 7);
  b.tor(0, 0, 0.475, 0.158, 0.016, "#1a0f14", PI / 2, "gl").box(-0.026, 0.15, 0.452, 0.052, 0.02, 0.046, GOLD, "me", 0.008);
  // Trunk hose, in bands.
  two((s) =>
    sheet(b, (u, v) => {
      const q = 0.045 + 0.088 * max(0, sin(v * PI)) ** 0.6;
      return [s * 0.092 + cos(u * PI * 2) * q, sin(u * PI * 2) * q, 0.24 + v * 0.2];
    }, 24, 6, (u) => (Math.floor(u * 24) % 4 < 2 ? D.velvet : D.slash), "m", true),
  );
  // A small collar of pleated linen.
  sheet(b, (u, v) => {
    const a = u * PI * 2;
    return [cos(a) * (0.13 + v * 0.085), sin(a) * (0.13 + v * 0.085) * 0.92, 0.8 + v * 0.021 + sin(a * 13) * 0.018 * (0.4 + v)];
  }, 78, 2, LACE, "m", true);
}

/** His long tail, that curls; or that comes round him, instead of going through the back of a chair or a mattress. */
function tail(b, back, rests) {
  let last = [0, -0.15, 0.42];
  for (let i = 1; i <= 26; i++) {
    const t = i / 26,
      u = t / 0.45,
      k = (t - 0.45) / 0.55,
      a = -0.2 + k * 6.6,
      r = 0.19 * (1 - k * 0.72),
      w = -PI / 2 + t * 2.1,
      q = rests ? [cos(w) * (0.15 + min(1, t * 3) * 0.24), sin(w) * (0.15 + min(1, t * 3) * 0.2), 0.42 - min(1, t * 2) * 0.09 + max(0, t - 0.8) * 0.3] : t < 0.45 ? [t * 0.18, -0.15 - sin(u * 1.7) * 0.32, 0.42 - sin(u * PI) * 0.13 + u ** 2 * 0.16] : [0.081 + k * 0.05, -0.617 + r * cos(a), 0.72 + r * sin(a)];
    b.rod(last, q, 0.036 - t * 0.012, back, "m", 7);
    last = q;
  }
}

/** The cloak from his shoulders and its turned facings of satin; or the master's furs. */
function cloak(b, D, furs) {
  const low = furs ? 0.12 : 0.3,
    open = furs ? 0.5 : 0.62;
  sheet(b, (u, v) => {
    const a = PI / 2 + open + u * (PI * 2 - open * 2),
      r = 0.2 + v ** 0.7 * (furs ? 0.13 : 0.15) + sin(u * 34) * 0.018 * v;
    return [cos(a) * r * 1.12, sin(a) * r * (sin(a) > 0 ? 0.95 : 1.02), 0.79 - v * (0.79 - low) + (v < 0.2 ? (0.2 - v) * 0.02 : 0)];
  }, 48, 12, (u, v) => (v > 0.9 && !furs ? D.satin : D.velvet));
  two((s) => {
    if (!furs)
      return sheet(b, (u, v) => {
        const a = PI / 2 - s * (open + 0.03 + u * 0.24 * (1 - v * 0.45)),
          r = 0.226 + v ** 0.7 * 0.15;
        return [cos(a) * r * 1.12, sin(a) * r * 0.97, 0.8 - v * 0.46 + u * 0.012];
      }, 4, 10, D.satin, "gl");
    for (let i = 0; i < 80; i++) {
      const v = i / 79,
        e = (i % 5) - 2,
        a = PI / 2 - s * (open - 0.03 + e * 0.06 * (1 - v * 0.3)),
        r = 0.226 + v ** 0.7 * 0.135;
      lock(b, [cos(a) * r * 1.1, sin(a) * r * 0.95, 0.79 - v * (0.75 - low)], [cos(a) * 0.2 + s * e * 0.16, sin(a) * 0.3, -1], [cos(a), sin(a), 0.1], 0.03, 0.1, FURS[(i * 5) % 3]);
    }
  });
  if (furs)
    for (let i = 0; i < 70; i++) {
      const a = PI / 2 + 0.4 + (i / 69) * (PI * 2 - 0.8),
        k = (i % 3) * 0.02;
      lock(b, [cos(a) * (0.17 + k), sin(a) * (0.15 + k), 0.825 - k * 0.8], [cos(a), sin(a), -0.75], [cos(a) * 0.7, sin(a) * 0.7, 0.7], 0.032, 0.095, FURS[(i * 5) % 3]);
    }
}

const HELD = [
  null,
  (b, D) => {
    b.rod([0, 0, -0.16], [0, 0.03, 0.26], 0.0125, "#6b3f22", "m", 7).rod([0, 0.03, 0.26], [0, 0.037, 0.31], 0.018, "#c9ccd4", "me", 7);
    b.mat(placed(0, 0.037, 0.31, 0.12), () => b.cyl(0, 0, 0, 0.004, 0.019, 0.075, D.satin, "m", 7));
  },
  (b) => {
    let last = null;
    for (let i = 0; i <= 10; i++) {
      const t = i * 0.19 - 0.75,
        q = [0, -0.03 + cos(t) * 0.1, 0.04 + sin(t) * 0.14];
      if (last) b.rod(last, q, 0.026 * sin((0.14 + i * 0.074) * PI) ** 0.6, i < 2 || i > 9 ? "#5a3d1a" : "#f2c230", "m", 7);
      last = q;
    }
  },
];

/** The villager: { I, L, A, torso, head, eye }, as the others (people.js). */
export function capuchin(o) {
  const D = DYES[o.cy ?? 0],
    kind = o.cv ?? 0,
    K = KINDS[kind],
    hat = o.ch ?? 0,
    hold = HELD[o.cm ?? 0],
    G = new T.Group(),
    I = new T.Group(),
    L = [],
    A = [];
  const mk = (f) => {
    const b = new Batch();
    f(b);
    return b.group();
  };
  const head = mk((b) =>
    b.at(0, 0, -0.86, 0, 1.4, () => {
      muzzle(b, 1.44, kind, o.ex == 4);
      tufts(b, 1.44, kind, hat < 2);
    }),
  );
  // What he takes off to lie down is apart: it goes away without his being made again.
  const off = [],
    round = mk((b) => tail(b, K.back, true)),
    out = mk((b) => tail(b, K.back)),
    apart = (on, f) => {
      const g = mk(f);
      on.add(g);
      off.push(g);
    };
  if (hat < 2) apart(head, (b) => b.at(0, 0, -0.86, 0, 1.4, () => beret(b, 1.575, D.hat, hat ? null : D.plume)));
  const torso = mk((b) => {
    doublet(b, D);
    // A chain of gold on the chest.
    for (let i = 0; i <= 14; i++) {
      const a = PI * (i / 14);
      b.sph(cos(a) * 0.15, 0.155 + sin(a) * 0.045, 0.755 - sin(a) * 0.115, 0.012, GOLD, "me", 1, 1, 1, 5);
    }
    b.sph(0, 0.206, 0.625, 0.027, GOLD, "me", 1, 0.5, 1, 10).sph(0, 0.219, 0.625, 0.015, D.satin, "gl", 1, 0.5, 1, 8);
  });
  if ((o.cw ?? 0) < 2) apart(torso, (b) => cloak(b, D, o.cw == 1));
  torso.add(out, round);
  I.add(head, torso);
  two((s) => {
    const l = mk((b) => {
      b.cyl(0, 0, -0.29, 0.058, 0.044, 0.22, D.hose, "m", 10).tor(0, 0, -0.1, 0.058, 0.011, D.satin, PI / 2, "gl");
      b.sph(0, 0.028, -0.315, 0.068, "#1a0f14", "gl", 0.86, 1.45, 0.72, 10).box(-0.052, -0.06, -0.37, 0.104, 0.19, 0.022, "#0f090c", "m", 0.01).sph(0, 0.095, -0.285, 0.018, GOLD, "me", 1, 0.8, 0.8, 6);
    });
    l.position.set(s * 0.092, 0.37, 0);
    const holds = s < 0 && !!hold,
      a = mk((b) => {
        sheet(b, (u, v) => {
          const r = 0.03 + 0.07 * max(0, sin((0.12 + v * 0.88) * PI)) ** 0.55;
          return [cos(u * PI * 2) * r, sin(u * PI * 2) * r, 0.055 - v * 0.17];
        }, 24, 6, (u) => (Math.floor(u * 24) % 4 < 2 ? D.doublet : D.slash), "m", true);
        b.mat(placed(0, 0, -0.11, holds ? -1.5 : -0.12), () => {
          b.cyl(0, 0, -0.16, 0.052, 0.042, 0.17, D.doublet, "m", 10).tor(0, 0, -0.155, 0.045, 0.017, LACE, PI / 2, "m");
          b.sph(0, 0.004, -0.205, 0.049, K.hand, "m", 0.85, 1, 1.1, 10).sph(-s * 0.035, 0.022, -0.195, 0.02, K.hand, "m", 0.8, 0.9, 1.6, 6);
        });
      });
    if (holds) apart(a, (b) => b.at(0, 0.215, -0.11, 0, 1, () => hold(b, D)));
    a.position.set(s * 0.215, 0.735, 0);
    a.rotation.z = s * (holds ? 0.28 : 0.2);
    L.push(l);
    // What he holds stays in front of him: that arm doesn't swing when he walks.
    A.push(holds ? new T.Group() : a);
    I.add(l, a);
  });
  // Small, medium, tall.
  I.scale.setScalar([0.92, 1, 1.07][o.ta ?? 1]);
  G.add(I);
  // So great a head hides the arms he raises: they go up on either side of it.
  // On a chair, his tail comes round; in bed or in the bath, neither hat, nor cloak, nor anything in his hand.
  let now;
  const rest = (how) => {
    if (how === now) return;
    now = how;
    const show = (g, on) => g.scale.setScalar(on ? 1 : 1e-4);
    show(out, !how);
    show(round, !!how);
    for (const g of off) show(g, how != "bed");
  };
  rest(null);
  G.userData = { rest, I, L, A, wide: 0.95, torso, head, eye: [EX * 1.4, (1.44 + EZ) * 1.4 - 0.86, 0.35] };
  return G;
}
