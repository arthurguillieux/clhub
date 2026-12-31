import * as T from "three";
import { dice, Kit as Base, lin } from "@/modules/village/engine/books";
import { DG, uB, uG } from "@/modules/village/engine/bricks";
import { knit, unravel } from "@/modules/village/engine/knit";
import { awayFromLamps } from "@/modules/village/engine/lamplight";
import { villager } from "@/modules/village/engine/people";
import { CRATE, FLOODED, FUSE, SHRUB } from "../domain/ground";

/** The picture of a round: the ground, the balloons, and the club's villagers. Everything that repeats is drawn at once, by kind. */
const { sin, cos, PI, min, max, abs, random } = Math;
export const TEAM = ["#ff5a6e", "#3fa9ff", "#ffc53d", "#8ee05a", "#a874ff", "#3b3f5c"];
const PLACES = {
  jardin: { sky: "#bfe6ff", a: "#8fcf6a", b: "#7fc25d", rim: "#d9b98c", path: "#e9cfa2", around: "#74b856", box: "#c98a4a", band: "#8a5a30", pot: "#c4643f", bush: "#2f8a4a", top: "#45a85c", flood: "#3fa0ea", hemi: ["#f2f8ff", "#6a8a4a", 0.62], sun: ["#ffe9bd", 0.8] },
  neige: { snow: true, sky: "#c9d8f2", a: "#eef4ff", b: "#dbe6f8", rim: "#9aaccb", path: "#c2d0e8", around: "#e6eefb", box: "#a9713f", band: "#6e4426", pot: "#8a93a8", bush: "#2c6b52", top: "#f4f8ff", flood: "#7fb8e6", hemi: ["#dfe9ff", "#8396c4", 0.66], sun: ["#ffdcae", 0.62] },
};
const MOST_DROPS = 1400;
class Kit extends Base {
  /** Another geometry, with its own colours. */
  put(g, m) {
    const q = g.clone().applyMatrix4(m);
    for (const [k, a] of [["position", this.P], ["normal", this.N], ["color", this.C]]) for (const v of q.attributes[k].array) a.push(v);
    return this;
  }
}
const plain = () => new T.MeshLambertMaterial({ vertexColors: true });
function many(geo, n, m = plain()) {
  const q = new T.InstancedMesh(geo, m, n);
  q.frustumCulled = false;
  q.count = 0;
  return q;
}
function flat(w) {
  const g = new T.PlaneGeometry(w, w);
  g.rotateX(-PI / 2);
  return g;
}
function softRound() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, "#fff");
  q.addColorStop(0.55, "rgba(255,255,255,.75)");
  q.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

/** A water balloon with its knot, or a snowball. White: it takes the colour of whoever put it there. */
function balloon(snow) {
  const k = new Kit();
  if (snow) k.ball(0, 0.36, 0, 0.36, "#ffffff", 1, 1, 1, 12).ball(0.16, 0.56, 0.12, 0.13, "#ffffff", 1, 1, 1, 7).ball(-0.2, 0.44, 0.2, 0.11, "#ffffff", 1, 1, 1, 7);
  else k.ball(0, 0.36, 0, 0.36, "#ffffff", 1, 1, 1, 14).ball(0, 0.73, 0, 0.09, "#ffffff", 1, 0.8, 1, 7).ball(0, 0.81, 0, 0.06, "#ffffff", 1.5, 0.6, 1.5, 7);
  return k.geo();
}
/** What waits under the crates: one balloon more, a longer splash, boots, a buoy. */
function treat(i) {
  const k = new Kit();
  k.rod([0, 0, 0], [0, 0.08, 0], 0.37, "#fff7e2", 16).tube(0, 0.08, 0, 0.32, 0.32, 0.02, ["#ff7a8c", "#4fb6ff", "#ffc53d", "#7fd86a"][i], 16);
  if (i === 0) k.ball(0, 0.42, 0, 0.24, "#e8344c", 1, 1.05, 1, 12).ball(0, 0.68, 0, 0.06, "#e8344c", 1.3, 0.8, 1.3, 6).ball(-0.09, 0.52, 0.17, 0.06, "#ffffff", 1, 1, 0.6, 6);
  if (i === 1) k.rod([-0.2, 0.2, 0], [0.12, 0.5, 0], 0.09, "#1f6fc0", 9).rod([0.1, 0.48, 0], [0.2, 0.57, 0], 0.13, "#ffc53d", 9).ball(0.31, 0.66, 0, 0.09, "#bfe8ff", 1, 1, 1, 7).ball(0.24, 0.8, 0, 0.06, "#bfe8ff", 1, 1, 1, 6).ball(0.4, 0.52, 0, 0.055, "#bfe8ff", 1, 1, 1, 6);
  if (i === 2) for (const s of [-1, 1]) k.box(s * 0.13, 0.18, -0.05, 0.17, 0.42, 0.18, "#f2b01e").box(s * 0.13, 0.18, 0.08, 0.17, 0.15, 0.22, "#f2b01e").box(s * 0.13, 0.13, 0.03, 0.19, 0.06, 0.36, "#5a3a1a");
  if (i === 3) {
    const up = new T.Matrix4().makeTranslation(0, 0.44, 0);
    k.add(new T.TorusGeometry(0.22, 0.1, 8, 20), up, "#ffffff");
    for (let q = 0; q < 4; q++) k.add(new T.TorusGeometry(0.22, 0.106, 8, 6, PI / 5), up.clone().multiply(new T.Matrix4().makeRotationZ((q * PI) / 2 + 0.2)), "#ff4f4f");
  }
  return k.geo();
}
function crate(P) {
  const k = new Kit().box(0, 0, 0, 0.84, 0.76, 0.84, P.box);
  for (const s of [-1, 1]) for (const y of [0.04, 0.64]) k.box(0, y, s * 0.425, 0.88, 0.1, 0.03, P.band).box(s * 0.425, y, 0, 0.03, 0.1, 0.88, P.band);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(a * 0.4, 0, b * 0.4, 0.1, 0.78, 0.1, P.band);
  if (P.snow) k.ball(0, 0.77, 0, 0.44, "#f7faff", 1, 0.2, 1, 10);
  else for (const [x, z, q] of [[-0.18, 0.14, "#e8453c"], [0.17, -0.12, "#e8453c"], [0.18, 0.2, "#8ec641"], [-0.17, -0.19, "#ffb13d"], [0, 0.01, "#e8453c"]]) k.ball(x, 0.79, z, 0.15, q, 1, 0.9, 1, 8);
  return k.geo();
}
/** Everything that never moves, in one piece. */
function surroundings(P, W, H, wx, wz) {
  const k = new Kit(), rnd = dice(77);
  k.box(0, -1, 0, 90, 0.9, 90, P.around, { skip: "bfrlu" }).box(0, -0.5, 0, W + 4.2, 0.42, H + 4.2, P.path).box(0, -0.4, 0, W + 0.9, 0.38, H + 0.9, P.rim);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) k.box(wx(x), -0.1, wz(y), 1, 0.1, 1, (x + y) % 2 ? P.a : P.b, { skip: "bfrlu" });
  const X = W / 2 + 2.9, Z = H / 2 + 2.7;
  const tree = (x, z, s) => {
    k.rod([x, -0.2, z], [x, 1.3 * s, z], 0.16 * s, "#7a5030", 7);
    if (P.snow) for (let i = 0; i < 3; i++) k.ball(x, (1.1 + i * 0.62) * s, z, (0.95 - i * 0.24) * s, P.bush, 1, 0.62, 1, 9).ball(x, (1.33 + i * 0.62) * s, z, (0.74 - i * 0.2) * s, P.top, 1, 0.42, 1, 9);
    else k.ball(x, 1.75 * s, z, 0.95 * s, P.bush, 1, 0.92, 1, 10).ball(x + 0.42 * s, 2.15 * s, z + 0.2 * s, 0.62 * s, P.top, 1, 0.9, 1, 9).ball(x - 0.5 * s, 2 * s, z - 0.1 * s, 0.55 * s, P.top, 1, 0.9, 1, 9);
  };
  for (let x = -X; x <= X + 0.1; x += 1.05) k.ball(x, 0.1, -Z, 0.72, P.bush, 0.95, 0.85, 0.8, 9).ball(x + 0.3, 0.5, -Z + 0.15, 0.34, P.top, 1, 0.7, 1, 8);
  for (const s of [-1, 1]) for (let z = -Z + 1; z <= Z; z += 1.05) k.ball(s * X, 0.1, z, 0.72, P.bush, 0.8, 0.85, 0.95, 9).ball(s * X, 0.5, z + 0.3, 0.32, P.top, 1, 0.7, 1, 8);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * PI * 2 + rnd() * 0.2, d = 1.32 + rnd() * 0.5, s = 1 + rnd() * 0.7;
    if (sin(a) < 0.55) tree(cos(a) * X * d * 1.05, sin(a) * Z * d - 1.2, s);
  }
  // Pennants between two poles.
  for (const s of [-1, 1]) k.rod([s * (X - 1.1), -0.1, -Z + 1.1], [s * (X - 1.1), 3.2, -Z + 1.1], 0.07, "#f4efe4", 7).ball(s * (X - 1.1), 3.25, -Z + 1.1, 0.13, "#ffc53d", 1, 1, 1, 8);
  for (let i = 0; i < 19; i++) {
    const u = ((i + 0.5) / 19) * 2 - 1;
    k.box(u * (X - 1.1), 2.8 - (1 - u * u) * 0.75, -Z + 1.1, 0.34, 0.3, 0.02, TEAM[i % 4]);
  }
  if (P.snow)
    for (const s of [-1, 1]) {
      const x = s * (X - 1.3), z = Z - 1.5;
      k.ball(x, 0.25, z, 0.5, "#f7faff", 1, 0.9, 1, 12).ball(x, 0.95, z, 0.36, "#f7faff", 1, 1, 1, 12).ball(x, 1.45, z, 0.26, "#f7faff", 1, 1, 1, 12).ball(x, 1.45, z + 0.27, 0.05, "#ff8a2a", 1, 1, 2, 6);
      for (const e of [-1, 1]) k.ball(x + e * 0.09, 1.53, z + 0.22, 0.035, "#1c1a24", 1, 1, 1, 6);
    }
  else
    for (let i = 0; i < 60; i++) {
      const s = rnd() < 0.5 ? -1 : 1, x = rnd() < 0.5 ? s * (W / 2 + 1.4 + rnd() * 0.7) : (rnd() - 0.5) * (W + 3);
      k.ball(x, -0.02, abs(x) > W / 2 + 1 ? (rnd() - 0.5) * (H + 3) : -(H / 2 + 1.5 + rnd() * 0.4), 0.09, ["#ffffff", "#ff9ab8", "#ffd84a", "#b49aff"][i % 4], 1, 0.7, 1, 6);
    }
  const shrub = new Kit().rod([0, 0, 0], [0, 0.26, 0], 0.36, P.pot, 12).box(0, 0.24, 0, 0.8, 0.07, 0.8, P.pot).ball(0, 0.62, 0, 0.43, P.bush, 1, 0.95, 1, 12).ball(0.06, 0.8, 0.04, 0.33, P.top, 1, 0.78, 1, 11).geo();
  for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) k.put(shrub, new T.Matrix4().makeTranslation(wx(x), 0, wz(y)).multiply(new T.Matrix4().makeRotationY(x * 2.1 + y)));
  return k.geo();
}

const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3(), S3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), COL = new T.Color();
const put = (m, x, y, z, s = 1, sy = s, a = 0) => m.count < m.instanceMatrix.count && m.setMatrixAt(m.count++, M4.compose(V3.set(x, y, z), Q4.setFromAxisAngle(UP, a), S3.set(s, sy, s)));

/** One of the village's villagers, on a ring of its colour, with what it may need: a buoy, a towel. */
function figure(seat, i) {
  const v = villager(seat.look), all = new T.Group();
  v.traverse((m) => m.isPoints && (m.visible = false));
  v.scale.setScalar(0.88);
  const own = (geo, m) => {
    const q = new T.Mesh(geo, m);
    q.userData.own = true;
    all.add(q);
    return q;
  };
  const ring = own(new T.RingGeometry(0.34, 0.47, 28), new T.MeshBasicMaterial({ color: lin(TEAM[i]), transparent: true, depthWrite: false }));
  ring.rotation.x = -PI / 2;
  ring.position.y = 0.03;
  ring.renderOrder = 2;
  const buoy = own(new T.TorusGeometry(0.33, 0.1, 9, 22), new T.MeshLambertMaterial({ color: "#ff5a4a" }));
  buoy.rotation.x = PI / 2;
  buoy.position.y = 0.55;
  const towel = own(new T.CylinderGeometry(0.22, 0.42, 0.5, 14, 1, true), new T.MeshLambertMaterial({ color: "#fdf6e6", side: T.DoubleSide }));
  towel.position.y = 0.62;
  // In one stroke, as in the village.
  all.add(knit(v));
  return { all, v, ring, buoy, towel, gait: 0, a: null, x: null, y: 0, leap: null };
}

export function createStage(host, { still, touch }) {
  // These two bend the village's horizon: flat here, and as they were when one leaves.
  const kept = [uB.value.clone(), uG.value.clone()];
  uB.value.set(5000, 0);
  uG.value.z = 0;
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  r.setPixelRatio(min(devicePixelRatio, touch ? 1.6 : 1.75));
  r.outputEncoding = T.sRGBEncoding;
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.08;
  host.append(r.domElement);
  const scene = new T.Scene(), lens = new T.PerspectiveCamera(30, 1, 1, 120), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(), soft = softRound();
  sun.position.set(-5, 10, 6);
  scene.add(hemi, sun);
  let V = null, P = PLACES.jardin, G = null, laid = "", cast = [], look = { d: 30, p: 1 }, shake = 0, bits = [];
  const wx = (x) => x - (V.w - 1) / 2, wz = (y) => y - (V.h - 1) / 2;

  function lay(terrain) {
    P = PLACES[terrain];
    if (G) {
      scene.remove(G.all);
      G.all.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    }
    scene.background = lin(P.sky);
    hemi.color.set(P.hemi[0]);
    hemi.groundColor.set(P.hemi[1]);
    hemi.intensity = P.hemi[2];
    sun.color.set(P.sun[0]);
    sun.intensity = P.sun[1];
    const n = V.w * V.h, all = new T.Group();
    const shadow = new T.MeshBasicMaterial({ map: soft, color: P.snow ? "#40557f" : "#1f4a20", transparent: true, opacity: 0.42, depthWrite: false });
    const puddle = new T.MeshBasicMaterial({ map: soft, color: P.snow ? "#ffffff" : "#1f86ee", transparent: true, opacity: 0.9, depthWrite: false });
    const water = new Kit().box(0, 0, 0, 1, 0.24, 1, P.flood).box(0, 0.24, 0, 0.6, 0.004, 0.09, "#d8f0ff", { skip: "bfrlu" }).geo();
    const kinds = {
      crates: many(crate(P), n),
      shades: many(flat(1.35), n * 2 + 40, shadow),
      balloons: many(balloon(P.snow), 48),
      drops: many(new T.SphereGeometry(0.13, 7, 5), MOST_DROPS, new T.MeshLambertMaterial(P.snow ? { color: "#ffffff", emissive: "#8fa6cc", emissiveIntensity: 0.35 } : { color: "#2f9cf4", emissive: "#0a50b0", emissiveIntensity: 0.5 })),
      pools: many(flat(1.12), n, puddle),
      water: many(water, n),
    };
    kinds.balloons.instanceColor = new T.InstancedBufferAttribute(new Float32Array(48 * 3), 3);
    kinds.pools.renderOrder = kinds.shades.renderOrder = 1;
    const items = [0, 1, 2, 3].map((i) => many(treat(i), 40));
    all.add(new T.Mesh(surroundings(P, V.w, V.h, wx, wz), plain()), ...Object.values(kinds), ...items);
    scene.add(all);
    G = { all, ...kinds, items, moving: [...Object.values(kinds), ...items] };
  }
  function clearCast() {
    for (const c of cast) {
      scene.remove(c.all);
      unravel(c.v);
      c.all.traverse((o) => {
        if (o.geometry && o.geometry !== DG) o.geometry.dispose();
        if (o.userData.own) o.material.dispose();
      });
    }
    cast = [];
  }
  function frame() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    r.setSize(w, h);
    lens.aspect = w / h;
    if (!V) return;
    // As close as the whole ground allows, clear of the buttons under it.
    const tall = w / h < 0.95, p = tall ? 1.02 : 0.93, foot = tall ? 0.23 : 0.03, f = Math.tan((lens.fov * PI) / 360);
    const d = max(((V.h + 2.6) * sin(p) + 2) / (2 * f * (0.95 - foot)), (V.w + (tall ? 2.7 : 3.4)) / (2 * f * lens.aspect) + V.h * 0.28);
    look = { d, p };
    lens.setViewOffset(w, h, 0, (h * foot) / 2, w, h);
    lens.updateProjectionMatrix();
  }
  const splashAt = (x, y, n, count, up, wide, size, d) => {
    for (let i = 0; i < count && bits.length < MOST_DROPS; i++) {
      const a = random() * PI * 2, s = wide * (0.35 + random());
      bits.push({ x: wx(x) + (random() - 0.5) * 0.5, z: wz(y) + (random() - 0.5) * 0.5, y: 0.2, v: up + random() * 2.5, a: cos(a) * s, b: sin(a) * s, s: size * (0.7 + random()), t: -n * 0.028, d });
    }
  };
  function stand(c, p, i, t, dt) {
    const { v } = c, { L, A, I } = v.userData, X = p.x + p.ex, Y = p.y + p.ey, first = c.x == null;
    if (first) [c.x, c.y] = [X, Y];
    // Soaked: a leap to the side.
    if (p.out && !c.out && !first) c.leap = { x: c.x, y: c.y, t: 0 };
    if (!p.out) c.leap = null;
    c.out = p.out;
    if (c.leap && c.leap.t < 1) {
      const g = c.leap;
      g.t = min(1, g.t + dt * 1.5);
      c.x = g.x + (X - g.x) * g.t;
      c.y = g.y + (Y - g.y) * g.t;
      c.all.position.y = sin(g.t * PI) * 2.6;
      v.rotation.x = still || g.t === 1 ? 0 : -g.t * PI * 2;
    } else {
      const k = 1 - Math.exp(-dt * (i === V.me ? 40 : 22));
      c.x += (X - c.x) * k;
      c.y += (Y - c.y) * k;
      c.all.position.y = 0;
    }
    c.all.position.x = wx(c.x);
    c.all.position.z = wz(c.y);
    const wins = V.over && V.winner === i;
    const a = wins ? 0 : p.out && !p.moves ? Math.atan2(-c.all.position.x, -c.all.position.z) : p.a;
    c.a ??= a;
    c.a += ((((a - c.a + PI) % (PI * 2)) + PI * 2) % (PI * 2) - PI) * (1 - Math.exp(-dt * 16));
    v.rotation.y = c.a;
    if (wins) {
      const s = sin(t * 9);
      A[0].rotation.x = A[1].rotation.x = -2.6 + s * 0.35;
      I.position.y = abs(s) * 0.3;
      L[0].rotation.x = L[1].rotation.x = 0;
    } else if (p.moves && !V.over) {
      c.gait += dt * p.speed * 3.6;
      const s = sin(c.gait);
      L[0].rotation.x = s * 0.8;
      L[1].rotation.x = -s * 0.8;
      A[0].rotation.x = -s * 0.75;
      A[1].rotation.x = s * 0.75;
      I.position.y = abs(s) * 0.1;
    } else {
      for (const o of [...L, ...A]) o.rotation.x *= 0.8;
      I.position.y *= 0.8;
      if (p.out) A[0].rotation.x = A[1].rotation.x = -0.55 + sin(t * 26) * 0.05;
    }
    c.ring.visible = !p.out;
    c.buoy.visible = p.buoy;
    c.towel.visible = p.out && !(c.leap?.t < 1);
    // Protected for a moment: it hovers a little, rather than blinking.
    if (p.safe > 0 && !p.out) c.all.position.y = 0.12 + sin(t * 9) * 0.06;
  }

  return {
    set(view, terrain, seats) {
      const other = V !== view;
      V = view;
      const key = [terrain, V.w].join();
      if (laid !== key) lay(terrain);
      laid = key;
      const who = JSON.stringify(seats.map((s) => s.look));
      if (cast.who !== who) {
        clearCast();
        cast = seats.map(figure);
        cast.who = who;
        cast.forEach((c) => scene.add(c.all));
      } else if (other) for (const c of cast) Object.assign(c, { x: null, a: null, leap: null, out: false });
      if (other) bits = [];
      frame();
    },
    hear(e) {
      if (e.k === "burst") {
        shake = min(0.12, shake + 0.045);
        for (const [x, y, n] of e.cells) splashAt(x, y, n, 9, 2.4, 1.4, 1, 0.72);
      }
      if (e.k === "crate") splashAt(e.x, e.y, 0, 5, 2, 1.8, 0.5, 0.6);
    },
    draw(t, dt) {
      if (!V || !G) return;
      const j = still ? 0 : shake;
      shake *= 0.86;
      lens.position.set(sin(t * 47) * j, sin(look.p) * look.d + cos(t * 53) * j, cos(look.p) * look.d);
      lens.lookAt(0, 0, 0);
      for (const m of G.moving) m.count = 0;
      const at = (i) => [wx(i % V.w), wz((i / V.w) | 0)];
      V.g.forEach((v, i) => {
        const [x, z] = at(i);
        if (v === CRATE) put(G.crates, x, 0, z);
        if (v === CRATE || v === SHRUB) put(G.shades, x + 0.06, 0.012, z + 0.08);
        if (v === FLOODED) put(G.water, x, -0.24 + 0.2 * min(1, (V.t - (V.risen.get(i) ?? -9)) * 3) + sin(t * 2.4 + x + z * 1.7) * 0.03, z);
      });
      for (const [i, o] of V.items) {
        const [x, z] = at(i), s = max(0.01, min(1, (V.t - o.at) * 5));
        put(G.shades, x, 0.012, z, 0.72);
        put(G.items[o.k], x, 0.06 + sin(t * 3 + i) * 0.05, z, s * 1.02, s, t * 1.1);
      }
      for (const b of V.bombs) {
        const u = b.from ? min(1, b.age / 0.45) : 1, [fx, fy] = b.from ?? [b.x, b.y], near = 1 - b.t / FUSE;
        const s = (min(1, b.age * 7) || 0.01) * (1 + sin(b.age * (7 + near * 12)) * (0.05 + near * 0.08) + near * 0.12);
        G.balloons.setColorAt(min(47, G.balloons.count), COL.copy(lin(P.snow ? "#ffffff" : TEAM[b.by])).lerp(lin(TEAM[b.by]), 0.6));
        put(G.balloons, wx(fx + (b.x - fx) * u), u < 1 ? sin(u * PI) * 2.2 : 0, wz(fy + (b.y - fy) * u), s, s * (2 - s), b.x * 2 + b.y);
        put(G.shades, wx(b.x), 0.013, wz(b.y), 0.8);
      }
      for (const [i, dry] of V.wet) if (dry > V.t) put(G.pools, at(i)[0], 0.02, at(i)[1], min(1, (dry - V.t) * 5 + 0.2) * 1.05);
      bits = bits.filter((q) => (q.t += dt) < q.d);
      for (const q of bits) {
        const y = q.y + q.v * q.t - 7 * q.t * q.t;
        if (q.t > 0 && y > 0) put(G.drops, q.x + q.a * q.t, y, q.z + q.b * q.t, q.s * (1 - (q.t / q.d) * 0.6));
      }
      for (const m of G.moving) {
        m.visible = m.count > 0;
        if (!m.count) continue;
        m.instanceMatrix.updateRange.count = m.count * 16;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      cast.forEach((c, i) => {
        c.all.visible = !!V.ps[i];
        if (V.ps[i]) stand(c, V.ps[i], i, t, dt);
      });
      awayFromLamps(() => r.render(scene, lens));
    },
    resize: frame,
    dispose() {
      clearCast();
      if (G) G.all.traverse((o) => (o.geometry?.dispose(), o.material?.dispose()));
      soft.dispose();
      r.dispose();
      r.forceContextLoss();
      r.domElement.remove();
      uB.value.copy(kept[0]);
      uG.value.copy(kept[1]);
    },
  };
}
