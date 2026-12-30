import * as T from "three";
import { FOREST, GATE, swell } from "../domain/woods";
import { SITES } from "../domain/sites";
import { Batch, base, bend, rand, shade } from "./bricks";
import { world } from "./state";

/** The Lost Woods seen from the village (domain/woods.ts): its trees, and the way in with its sign. */

const DARK = ["#1f5140", "#24594a", "#1c4a44"];
/** A bare cone: neither the top nor the underside, that nobody sees. Four times lighter than a full one, for hundreds of trees. */
const cone = (r, h, n) =>
  base("bare" + [r, h, n], () => {
    const P = [],
      N = [],
      U = [],
      up = r / Math.hypot(r, h),
      out = h / Math.hypot(r, h);
    for (let i = 0; i < n; i++) {
      const [a, c] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2],
        at = (q) => [Math.sin(q), Math.cos(q)];
      for (const [q, k] of [[a, 1], [c, 1], [(a + c) / 2, 0]]) {
        const [x, z] = at(q);
        P.push(x * r * k, k ? 0 : h, z * r * k);
        N.push(x * out, up, z * out);
        U.push(0, 0);
      }
    }
    const g = new T.BufferGeometry();
    for (const [name, v, w] of [["position", P, 3], ["normal", N, 3], ["uv", U, 2]]) g.setAttribute(name, new T.Float32BufferAttribute(v, w));
    return g;
  });
const put = (b, z, r, h, col, k, n) => b.geo(cone(r, h, n), new T.Matrix4().makeTranslation(0, z, 0), col, k);
/** Tall and slender; those behind only show their tops. */
const tall = (b, { x, y, s, i, front }, m) =>
  b.at(x, y, swell(x, y) - 0.1, i, s, () => {
    const c = m.dec == "hall" && i % 4 == 0 ? "#6b4a2c" : DARK[i % 3],
      n = front ? 8 : 6;
    if (front) b.cyl(0, 0, 0, 0.14, 0.21, 0.9, "#5b4636", "m", 6);
    for (const [r, z, h, k] of front ? [[0.95, 0.55, 1.15, 1], [0.76, 1.2, 1.05, 1.12], [0.52, 1.85, 1.15, 1.26]] : [[0.98, 0.5, 1.5, 0.96], [0.62, 1.6, 1.4, 1.18]]) {
      put(b, z, r, h, shade(c, k), "m", n);
      if (m.snow) put(b, z + h * 0.42, r * 0.62, h * 0.62, "#e6ecfb", "sn", n);
    }
  });

/** A bough: thick knots one after the other, so that it looks alive. */
export const bough = (b, pts, r0, r1, col) => {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [p, q] = [pts[i], pts[i + 1]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
      k = Math.max(1, Math.round(l / 0.34));
    for (let j = 0; j < k; j++) {
      const u = (i + j / k) / n,
        t = j / k,
        r = r0 + (r1 - r0) * u;
      b.sph(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, r * (1 + Math.sin((i + t) * 5) * 0.08), shade(col, 0.92 + ((i * 3 + j) % 4) * 0.05), "m", 1, 1, 1.25, 9);
    }
  }
};

/** Words painted on a plank; drawn once. */
const words = {};
export function plank(text, w, h, { ink = "#3b2413", wood = "#c99a5f", size = 0.5 } = {}) {
  const map = (words[text + w] ??= (() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = Math.round((512 * h) / w);
    const g = c.getContext("2d");
    g.fillStyle = wood;
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(70,38,12,${0.05 + (i % 5) * 0.025})`;
      g.fillRect(0, (i * 37.7) % c.height, c.width, 1.5 + (i % 3));
    }
    const lines = text.split("\n");
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach((l, i) => {
      let px = (c.height / lines.length) * size;
      g.font = `800 ${px}px Georgia, serif`;
      px *= Math.min(1, (c.width * 0.88) / g.measureText(l).width);
      g.font = `800 ${px}px Georgia, serif`;
      g.fillText(l, c.width / 2, ((i + 0.54) * c.height) / lines.length);
    });
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    return bend(new T.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  })());
  return new T.Mesh(new T.PlaneGeometry(w, h), map);
}

const EYES = [[-0.75, 1.5, 0.05], [0.55, 2.2, 0.045], [0.9, 0.95, 0.06], [-0.2, 2.75, 0.04]];
function works(b) {
  const stripes = (x0, z, tilt) => {
    for (let i = 0; i < 9; i++) {
      const u = x0 + i * 0.36,
        [z0, z1] = [z + i * tilt, z + (i + 1) * tilt];
      b.slab([[u, 1.35, z0 + 0.2], [u + 0.36, 1.35, z1 + 0.2], [u + 0.36, 1.41, z1 + 0.2], [u, 1.41, z0 + 0.2]], 0.2, i % 2 ? "#fff6e2" : "#e0503c");
    }
  };
  for (const x of [-1.35, 1.35]) for (const y of [-0.32, 0.32]) b.slab([[x - 0.05, 1.38 + y, 0.05], [x + 0.05, 1.38 + y, 0.05], [x + 0.05, 1.38, 1.05], [x - 0.05, 1.38, 1.05]], 0.06, "#8a6244");
  stripes(-1.62, 0.78, 0);
  stripes(-1.62, 0.36, 0.01);
  b.sph(1.35, 1.4, 1.16, 0.12, "#ffb52e", "tw").halo(1.35, 1.4, 1.16, 1.5, "#a8641c").cyl(1.35, 1.4, 1.02, 0.08, 0.09, 0.07, "#3b3a44", "m", 10);
  for (const [x, y] of [[-2.3, 1.9], [2.35, 1.75]]) b.box(x - 0.17, y - 0.17, 0.03, 0.34, 0.34, 0.05, "#e8702a", "m", 0.02).cyl(x, y, 0.06, 0.035, 0.13, 0.42, "#e8702a", "m", 12).cyl(x, y, 0.2, 0.082, 0.1, 0.1, "#fff6e2", "m", 12);
}
/** The way in: two old trees that lean on each other, and the dark between them. It looks to the east. */
function gate(m) {
  const G = new T.Group(),
    b = new Batch(),
    bark = "#5a4534";
  world.seed = 23;
  // The dark, and those who look out of it.
  const arch = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 14) * Math.PI;
    return [-Math.cos(a) * 2, -0.55, Math.sin(a) ** 0.7 * 3.7];
  });
  b.poly(arch, "#06120f", "on").poly(arch.map(([x, , z]) => [x * 0.98, -0.3, z * 0.55]), "#0b2a26", "on");
  EYES.forEach(([x, z, r], i) => {
    for (const s of [-1, 1]) b.sph(x + s * r * 2.2, -0.24, z, r, "#ffe58a", i % 2 ? "tw" : "tw2", 1, 0.3, 1.15, 8);
  });
  for (const s of [-1, 1]) {
    bough(b, [[s * 2.7, 0, -0.1], [s * 2.35, 0.1, 1.2], [s * 2.5, -0.1, 2.4], [s * 1.9, 0, 3.6], [s * 0.7, 0.1, 4.3], [-s * 0.6, 0, 4.55]], 0.72, 0.26, bark);
    bough(b, [[s * 2.4, 0, 3], [s * 3.3, 0.2, 4.1], [s * 3.6, 0.1, 5.2]], 0.34, 0.13, bark);
    for (const [x, y, r] of [[3.6, 0.7, 0.3], [2.9, 1.2, 0.26], [1.9, 0.9, 0.24], [3.5, -0.6, 0.28]]) bough(b, [[s * 2.6, 0, 0.55], [s * ((x + 2.6) / 2), y / 2, 0.26], [s * x, y, -0.05]], r, 0.1, bark);
    // A knot that looks like a sleepy eye.
    b.sph(s * 2.33, 0.62, 1.9, 0.2, shade(bark, 0.55), "m", 1, 0.4, 0.55, 10);
  }
  for (let i = 0; i < 9; i++) {
    const a = 0.35 + i * 0.3,
      x = -Math.cos(a) * 1.85,
      z = 4.15 - Math.abs(x) * 0.42,
      l = 0.7 + rand() * 1.1;
    b.cyl(x, 0.25, z - l, 0.02, 0.035, l, i % 2 ? "#4d7a4a" : "#3f6b52", "m", 4).sph(x, 0.25, z - l, 0.07, "#6d9a55", "m", 1, 1, 1.4, 6);
  }
  const leaf = m.dec == "hall" ? "#8a5a2c" : "#26594a";
  for (const [x, y, z, r] of [[-3.5, -0.2, 5.3, 1.25], [-2, -0.5, 5.7, 1.3], [0, -0.5, 5.9, 1.45], [2, -0.5, 5.6, 1.3], [3.6, -0.2, 5.4, 1.2], [-0.9, 0.3, 5.1, 0.8], [1.2, 0.3, 5.15, 0.8]]) {
    b.sph(x, y, z, r, shade(leaf, 0.85 + rand() * 0.35), "m", 1.1, 1, 0.75, 10);
    if (m.snow) b.sph(x, y, z + r * 0.36, r * 0.86, "#eef2ff", "sn", 1.1, 1, 0.5, 10);
  }
  // Moss and mushrooms at the feet, that glow a little.
  for (let i = 0; i < 12; i++) {
    const s = i % 2 ? 1 : -1,
      x = s * (1.9 + rand() * 2),
      y = 0.85 + rand() * 0.9,
      k = 0.5 + rand() * 0.6;
    b.at(x, y, 0, 0, k, () => b.cyl(0, 0, 0, 0.045, 0.06, 0.24, "#dff5ea", "m", 6).cap(0, 0, 0.22, 0.17, "#5fe0c0", 0.5, 0, "on"));
    if (i % 4 == 0) b.halo(x, y, 0.2, 1.1, "#1f7a68");
  }
  b.pool(-3.4, -0.6, 0.07, 6.8, 5, "#1d7a66").halo(0, 0.1, 1.5, 5, "#0f4a42");
  // As long as it is closed, the works: two trestles, their striped planks, the lamp, the cones, a wheelbarrow of leaves.
  if (!SITES.bois.open) works(b);
  G.add(b.group());
  const board = plank(SITES.bois.open ? `${SITES.bois.n}\nBonne chance.` : `${SITES.bois.n}\nEN CONSTRUCTION`, 2.9, 0.95, { size: 0.62 });
  board.position.set(0, 3.2, 1.16);
  board.rotation.set(-0.06, 0, 0.03);
  G.add(board);
  const back = new Batch();
  back.box(-1.52, 0.96, 2.68, 3.04, 0.07, 1.06, "#8a5a35", "wv", 0.02);
  for (const x of [-1.1, 1.1]) back.cyl(x, 0.75, 3.6, 0.025, 0.025, 1, "#c9b184", "m", 5);
  G.add(back.group());
  G.rotation.y = Math.PI / 2;
  G.position.set(GATE.x, 0, GATE.y);
  return G;
}

export const PLAIN = bend(new T.MeshLambertMaterial({ vertexColors: true }));
/** The same, but what stands between the camera and me opens up: one sees who walks into the trees. Only used from close by. */
const uMe = { value: new T.Vector3() };
export const OPEN = (() => {
  const m = bend(new T.MeshLambertMaterial({ vertexColors: true })),
    bent = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    bent(s);
    s.uniforms.uMe = uMe;
    s.vertexShader = "varying vec3 vAt;\n" + s.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvAt = mvPosition.xyz;");
    s.fragmentShader =
      "varying vec3 vAt; uniform vec3 uMe;\n" +
      s.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        if (vAt.z > uMe.z + 0.2) {
          float off = length((vAt.xy / vAt.z - uMe.xy / uMe.z) * uMe.z) / 2.1;
          if (off < 0.55 + 0.45 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;
        }`,
      );
  };
  return m;
})();
/** The trees of each ground that has been drawn. */
const stands = new Set();
/** Those trees too open up in front of me. */
export function thatOpen(trees) {
  trees.traverse((o) => {
    o.receiveShadow = false;
    if (!o.isMesh) return;
    o.material = PLAIN;
    stands.add(o);
    o.geometry.addEventListener("dispose", () => stands.delete(o));
  });
  return trees;
}
/** `near`: I am close to them; `at`: where I am, for the camera. */
export function openTrees(near, at) {
  if (near) uMe.value.copy(at);
  for (const o of stands) o.material = near ? OPEN : PLAIN;
}
/** All that is seen from the village: drawn with its ground, once for a season and an hour. `free`: is there room there? */
export function woodsEdge(m, free) {
  const b = new Batch(),
    G = new T.Group();
  // The nearest first, seen from the village: what they hide isn't painted for nothing.
  [...FOREST].sort((p, q) => q.x + q.y * 0.5 - p.x - p.y * 0.5).forEach((t) => free(t.x, t.y) && tall(b, t, m));
  const trees = b.group();
  // So many trees: their own shade is in their colours already, and a plain paint is enough from so far.
  trees.traverse((o) => (o.castShadow = false));
  thatOpen(trees);
  // A crumb of the other paint, so that it is ready before anyone comes near.
  const crumb = new T.Mesh(new T.BufferGeometry(), OPEN);
  for (const n of ["position", "normal", "color"]) crumb.geometry.setAttribute(n, new T.Float32BufferAttribute(new Array(9).fill(0), 3));
  crumb.position.set(GATE.x, -1, GATE.y);
  G.add(trees, gate(m), crumb);
  return G;
}
