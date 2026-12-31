import * as T from "three";
import { lamps } from "./bookhall";
import { Kit, lin, misty } from "./books";

const GOLD = "#b98a34",
  DARK = "#2c170b",
  BLUE = "#24489a",
  two = (f) => (f(-1), f(1));
/** The organ: five towers of tin, gilded wood, three keyboards; `light(note, on)`. */
export function organ() {
  const G = new T.Group(), k = new Kit(), at = [], z0 = -15.6;
  k.box(0, 0, z0 - 0.6, 15.2, 4.3, 2.6, "#1a3680").box(0, 4.3, z0 - 0.5, 15.5, 0.35, 2.9, GOLD).box(0, 0, z0 - 0.5, 15.4, 0.4, 2.8, DARK).box(0, 0, -17.35, 16, 15.3, 0.2, "#0e1838");
  for (const x of [-6.4, -4.2, 4.2, 6.4]) {
    k.box(x, 0.8, z0 + 0.72, 1.7, 2.9, 0.08, GOLD).box(x, 0.9, z0 + 0.75, 1.5, 2.7, 0.08, BLUE).ball(x, 2.2, z0 + 0.8, 0.42, GOLD, 1, 1.2, 0.2, 18);
  }
  // Pipes: towers that come forward, flats between them that dip like a wave.
  const pipe = (x, z, y, h, r) => at.push({ x, z, y, h, r }),
    TOWERS = [[0, 9, 7, 0.27], [-4.3, 7.6, 5, 0.25], [4.3, 7.6, 5, 0.25], [-7, 9.4, 5, 0.27], [7, 9.4, 5, 0.27]];
  for (const [x, h, n, r] of TOWERS) {
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) / ((n - 1) / 2);
      pipe(x + u * r * n * 0.82, z0 + 0.35 + Math.cos(u * 1.35) * 0.62, 4.9, h * (1 - Math.abs(u) * 0.2), r * 0.94);
    }
    const w = r * n * 1.85;
    k.box(x, 4.65, z0 + 0.4, w + 0.2, 0.3, 1.7, DARK).tube(x, 3.95, z0 + 0.55, 0.12, w * 0.46, 0.7, "#1a3680", 16).tube(x, 4.5, z0 + 0.55, w * 0.44, w * 0.5, 0.16, GOLD, 16).ball(x, 3.85, z0 + 0.55, 0.2, GOLD);
    const top = 4.9 + h + 0.55;
    k.box(x, top, z0 + 0.3, w + 0.4, 0.3, 1.9, GOLD).box(x, top + 0.3, z0 + 0.3, w, 0.35, 1.6, BLUE).box(x, top + 0.65, z0 + 0.3, w * 0.7, 0.18, 1.2, GOLD).ball(x, top + 1.1, z0 + 0.4, 0.34, GOLD);
    for (let i = 0; i < 9; i++) k.ball(x - w / 2 + (i / 8) * w, top - 0.12 - Math.abs(Math.sin((i / 8) * Math.PI * 2)) * 0.12, z0 + 1.2, 0.13, GOLD, 1, 1.3, 0.6, 8);
    two((s) => k.box(x + s * (w / 2 + 0.1), 4.9, z0 + 0.2, 0.16, h + 0.7, 1.2, "#1a3680"));
  }
  for (const [a, b, h, dip, n] of [[-3.05, -2.1, 6, 0.8, 5], [2.1, 3.05, 6, 0.8, 5], [-5.75, -5.6, 5, 0, 1], [5.6, 5.75, 5, 0, 1]]) for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0;
    pipe(a + (b - a) * t, z0 + 0.35, 4.9, h - Math.sin(t * Math.PI) * dip * 2, 0.115);
  }
  for (let i = 0; i < 27; i++) if (Math.abs(i - 13) > 1) pipe(-7.2 + i * 0.554, z0 - 0.4, 4.9, 7 + Math.sin(i * 0.9) * 1.6, 0.17);
  // The keyboards, the stops, the bench.
  k.box(0, 0, -14.1, 2.9, 0.95, 1.2, "#5e3417").box(0, 0.95, -14.45, 2.9, 1.15, 0.5, "#5e3417").box(0, 1.55, -14.15, 1.3, 0.75, 0.05, "#7a4822", {});
  k.box(0, 1.6, -14.1, 0.9, 0.55, 0.03, "#f6ecd2");
  for (let m = 0; m < 3; m++) {
    const y = 0.98 + m * 0.13, z = -13.72 - m * 0.2;
    k.box(0, y - 0.05, z, 1.9, 0.05, 0.3, DARK);
    for (let i = 0; i < 28; i++) k.box(-0.87 + i * 0.0645, y, z, 0.058, 0.03, 0.28, "#fbf5e4", { skip: "bu" });
    for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) k.box(-0.84 + i * 0.0645, y + 0.03, z - 0.05, 0.03, 0.025, 0.17, "#15110f", { skip: "bu" });
  }
  two((s) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.rod([s * (1.12 + j * 0.13), 1.15 + i * 0.2, -14.2], [s * (1.12 + j * 0.13), 1.15 + i * 0.2, -14.08], 0.045, j % 2 ? "#fbf5e4" : GOLD, 8);
    k.tube(s * 1.3, 0.95, -13.75, 0.09, 0.05, 0.3, GOLD);
  });
  k.box(0, 0.5, -12.75, 1.8, 0.1, 0.55, "#7a4822").box(0, 0.6, -12.75, 1.7, 0.06, 0.5, BLUE);
  two((s) => k.box(s * 0.75, 0, -12.75, 0.1, 0.5, 0.45, DARK));
  for (let i = 0; i < 15; i++) k.box(-0.77 + i * 0.11, 0.04, -13.35, 0.06, 0.05, 0.7, "#a8743e");
  const wood = misty(new T.MeshLambertMaterial({ vertexColors: true }));
  G.add(new T.Mesh(k.geo(), wood));
  // Tin: a picture of what it would reflect.
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 128, 0);
  for (const [t, col] of [[0, "#20263a"], [0.16, "#6d7488"], [0.3, "#fff6e0"], [0.4, "#c9c6c4"], [0.58, "#6b6f80"], [0.72, "#3a3f55"], [0.86, "#d99a4a"], [1, "#2a2030"]]) q.addColorStop(t, col);
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128);
  const v = g.createLinearGradient(0, 0, 0, 128);
  v.addColorStop(0, "rgba(255,255,255,.25)");
  v.addColorStop(1, "rgba(10,8,30,.45)");
  g.fillStyle = v;
  g.fillRect(0, 0, 128, 128);
  const tin = new T.CanvasTexture(c);
  tin.encoding = T.sRGBEncoding;
  const lathe = new T.LatheGeometry([[0.25, 0], [1, 0.09], [1, 1]].map((p) => new T.Vector2(...p)), 18),
    pipes = new T.InstancedMesh(lathe, new T.MeshMatcapMaterial({ matcap: tin }), at.length),
    lip = new Kit().box(0, 0, 0, 1.15, 1, 0.5, "#0b0a12").box(0, 1, 0.1, 1.2, 0.18, 0.6, "#e8dcc0").geo(),
    mouths = new T.InstancedMesh(lip, wood, at.length),
    M = new T.Matrix4(),
    one = new T.Quaternion(),
    white = lin("#ffffff");
  at.forEach((p, i) => {
    pipes.setMatrixAt(i, M.compose(new T.Vector3(p.x, p.y, p.z), one, new T.Vector3(p.r, p.h, p.r)));
    pipes.setColorAt(i, white);
    mouths.setMatrixAt(i, M.compose(new T.Vector3(p.x, p.y + p.h * 0.09 + p.r * 0.9, p.z + p.r * 0.86), one, new T.Vector3(p.r, p.r * 1.1, p.r * 0.5)));
  });
  pipes.frustumCulled = mouths.frustumCulled = false;
  G.add(pipes, mouths);
  // Low notes in the tall pipes, high ones in the small: each its own.
  const tall = at.map((p, i) => [p.h, i]).sort((a, b) => b[0] - a[0]).map((q) => q[1]),
    heat = at.map(() => 0),
    want = at.map(() => 0),
    warm = new T.Color(),
    of = (n) => tall[Math.max(0, Math.min(tall.length - 1, Math.round(((n - 36) / 60) * (tall.length - 1))))];
  const S = Array.from({ length: 260 }, () => ({ t: 9 })), dust = lamps(S.map(() => [0, -99, 0]), 0.5, "#ffd27a");
  G.add(dust);
  let turn = 0;
  const puff = (n) => {
    const p = at[of(n)];
    for (let i = 0; i < 5; i++) {
      const s = S[turn++ % S.length];
      Object.assign(s, { t: 0, x: p.x + (Math.random() - 0.5) * 0.3, y: p.y + p.h + 0.2, z: p.z + 0.2, u: (Math.random() - 0.5) * 0.7, v: 0.7 + Math.random() * 0.9, w: Math.random() * 0.8 });
    }
  };
  G.userData = { light(n, on) {
    want[of(n)] = on ? 1 : 0;
    if (on) puff(n);
  }, tick(dt) {
    let moved = false;
    heat.forEach((h, i) => {
      const n = h + (want[i] - h) * Math.min(1, dt * (want[i] ? 14 : 4));
      if (Math.abs(n - h) > 0.002) {
        heat[i] = n;
        pipes.setColorAt(i, warm.setRGB(1 + n * 1.5, 1 + n * 0.75, 1 - n * 0.35));
        moved = true;
      }
    });
    if (moved) pipes.instanceColor.needsUpdate = true;
    const p = dust.geometry.attributes.position;
    S.forEach((s, i) => {
      if (s.t > 4) return p.setY(i, -99);
      s.t += dt;
      p.setXYZ(i, s.x + s.u * s.t + Math.sin(s.t * 2 + i) * 0.12, s.y + s.v * s.t, s.z + s.w * s.t);
    });
    p.needsUpdate = true;
  } };
  return G;
}
