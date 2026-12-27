import * as T from "three";
import { Batch, bentVertex, clamp, now, rand, shade, still, uB, uG } from "./bricks";
import { burst } from "./dust";
import { playAura } from "./sound";
import { isPhone, lens, target } from "./space";
import { world } from "./state";
import { air } from "./sun";

/**
 * What everybody sees of the east from the village: over the trees, the tower; across each road that goes there, something violet that
 * lets nobody by (data/east.ts tells for whom it opens).
 */

const TAU = Math.PI * 2;
/** Where it stands across the roads, one after the other; and the road I am on. */
const veils = () => world.roads.map((y) => [world.bounds.x1 + 0.9, y + 1]);
const wayOf = (y) => world.roads.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
/** The forest and its tower, seen from the village: at the end of its second road, or nearly. */
const woodsAt = () => [world.bounds.x1 + 0.9, world.roads[1] + 1];
export const barred = () => world.east?.way != "open";

/** How far behind the gate it stands, and how small it looks from here. */
const FAR = 92;
const SMALL = 0.68;
/** The hill it stands on, for it to be seen over the trees. */
const HILL = 9;
/** The dark tops of the forest it stands behind: with the rest of the scenery, in its mist. */
export function farWoods() {
  const b = new Batch(),
    [x0, y0] = woodsAt(),
    snow = !!air().snow;
  world.seed = 77;
  for (let i = 0; i < 150; i++) {
    const x = x0 + 11 + (i / 150) * 34,
      y = y0 - 6 + (rand() - 0.5) * 74,
      s = 2.2 + rand() * 1.7,
      c = shade("#1d2f42", 0.8 + rand() * 0.4);
    b.cyl(x, y, 0.2, 0, s * 0.42, s * 0.8, c, "m", 6).cyl(x, y, 0.4 + s * 0.42, 0, s * 0.3, s * 0.62, shade(c, 1.18), "m", 6);
    if (snow) b.cyl(x, y, 0.45 + s * 0.7, 0, s * 0.17, s * 0.36, "#b9c1e6", "m", 6);
  }
  return b.group();
}

/** What is that far has its haze painted on: the mist of the village would leave nothing of it. */
const clear = {};
let far = null;
/** The tower as it is from afar: a dark shape in the haze, its lit windows, what burns at its top. The real one is in easttower.js. */
export function farTower() {
  const b = new Batch(),
    cx = 0,
    cy = 0,
    snow = !!air().snow,
    // How much of its colours the air takes: a bright sky would leave it none.
    haze = air().lit ? 0.47 : 0.24,
    hor = new T.Color(air().hor),
    veiled = (c, k = haze) => "#" + new T.Color(c).lerp(hor, k).getHexString();
  world.seed = 78;
  // Its hill, and the last trees around its foot.
  const slope = (r) => -HILL * Math.min(1, Math.max(0, (r - 5) / 25)) ** 1.25;
  for (const [r, R, z] of [[5.8, 13, 0], [13, 22, 1], [22, 32, 2]]) b.cyl(0, 0, slope([13, 22, 32][z]) - 0.6, r, R, slope(r) - slope([13, 22, 32][z]) + 0.6, veiled(snow ? "#8f9bd0" : "#33524e", haze + 0.1), "m", 18);
  for (let i = 0; i < 90; i++) {
    const a = rand() * TAU,
      r = 6.5 + rand() * 24,
      s = 3 + rand() * 2.4;
    b.cyl(Math.sin(a) * r, Math.cos(a) * r, slope(r) - 0.6, 0, s * 0.45, s * 1.5, veiled(shade("#1d2f42", 0.85 + rand() * 0.4), haze + 0.08), "m", 6);
  }
  const body = veiled("#453c69"),
    dark = veiled("#2f2850");
  b.cyl(cx, cy, 0, 4.6, 5.6, 1.4, dark, "m", 16).cyl(cx, cy, 1, 3.7, 4.5, 17, body, "m", 16);
  for (let i = 0; i < 4; i++) b.cyl(cx + Math.sin(0.8 + (i * TAU) / 4) * 4.3, cy + Math.cos(0.8 + (i * TAU) / 4) * 4.3, 0, 0.35, 1.2, [9, 7, 11, 8][i], dark, "m", 6);
  // The stair around it, and the crown with the gap where it fell.
  for (let i = 0; i < 46; i++) {
    if ((i > 13 && i < 16) || (i > 31 && i < 35)) continue;
    const u = i / 46,
      a = 0.6 + u * TAU * 2.4;
    b.at(cx + Math.sin(a) * (4.75 - u * 0.75), cy + Math.cos(a) * (4.75 - u * 0.75), 1.4 + u * 14, 0, 1, () => b.box(-0.4, -0.4, 0, 0.8, 0.8, 0.28, shade(body, 1.25)));
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      gone = Math.abs(Math.atan2(Math.sin(a + 0.9), Math.cos(a + 0.9))) < 0.75;
    if (gone) continue;
    b.at(cx + Math.sin(a) * 4.1, cy + Math.cos(a) * 4.1, 17.4, 0, 1, () => {
      b.box(-0.8, -0.8, 0, 1.6, 1.6, 0.9, shade(body, 1.1));
      if (i % 2) b.box(-0.5, -0.5, 0.9, 1, 1, 0.9 + rand() * 0.5, shade(body, 0.95));
    });
  }
  b.cyl(cx, cy, 17.6, 2.1, 2.4, 4.2, dark, "m", 12).cyl(cx, cy, 21.4, 0.1, 3, 5.6, veiled("#2a2247"), "m", 10).cyl(cx, cy, 26.6, 0.02, 0.12, 2, dark, "m", 5);
  // Stones that never finished falling, on the side that gave way.
  for (let i = 0; i < 11; i++) b.at(cx - 4 - rand() * 2.6, cy + 1.5 + rand() * 3, 13 + rand() * 8, rand() * 4, 1, () => b.box(0, 0, 0, 0.4 + rand() * 0.6, 0.4 + rand() * 0.5, 0.4 + rand() * 0.5, body));
  // Its windows, towards the village.
  for (const [a, z, c] of [[-1.5, 5.6, "#ffb85c"], [-1.05, 8.4, "#b98bff"], [-1.9, 10.8, "#ffb85c"], [-1.35, 13.2, "#ff5a6e"], [-2.2, 14.6, "#b98bff"], [-0.6, 11.6, "#ffb85c"]]) {
    const r = 4.45 - z * 0.045,
      [x, y] = [cx + Math.sin(a) * r, cy + Math.cos(a) * r];
    b.sph(x, y, z, 0.34, c, "on", 0.8, 0.8, 1.9, 7).halo(x, y, z, 4.2, shade(c, 0.6));
  }
  b.sph(cx - 2.2, cy + 0.9, 19.6, 1.1, "#c79bff", "on", 1, 1, 1.3, 10).halo(cx - 2.6, cy + 1.1, 19.8, 17, "#6b3fc0").halo(cx - 2.6, cy + 1.1, 19.8, 8, "#a57bea");
  far = b.group();
  const [x0, y0] = woodsAt();
  far.position.set(x0 + FAR, 0, y0 - 24);
  far.scale.setScalar(SMALL);
  far.traverse((o) => {
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = false;
    o.raycast = () => {};
    if (!o.material) return;
    const { uuid } = o.material;
    if (!clear[uuid]) {
      clear[uuid] = o.material.clone();
      if (o.isMesh) {
        clear[uuid].fog = false;
        clear[uuid].onBeforeCompile = () => {};
      } else clear[uuid].uniforms = { ...o.material.uniforms, uB: { value: new T.Vector2(900, 0) } };
      clear[uuid].userData.kept = true;
    }
    o.material = clear[uuid];
  });
  return far;
}
const p3 = new T.Vector3();
/** It stands on the horizon, wherever one looks from: the ground of the village bends, and would hide it. Once the camera is placed. */
export function farLife() {
  if (!far?.parent) return;
  far.visible = world.scene.t == "village" && !uG.value.z;
  if (!far.visible) return;
  const { position: at } = far,
    from = lens.position;
  // The highest line the ground reaches, that way.
  let top = -9;
  for (let k = 0.12; k <= 1; k += 0.04) {
    p3.set(from.x + (at.x - from.x) * k, 0, from.z + (at.z - from.z) * k).applyMatrix4(lens.matrixWorldInverse);
    if (p3.z > -1) continue;
    const q = Math.max(0, -p3.z - uB.value.x);
    top = Math.max(top, (p3.y - uB.value.y * q * q) / -p3.z);
  }
  const e = lens.matrixWorldInverse.elements;
  p3.set(at.x, 0, at.z).applyMatrix4(lens.matrixWorldInverse);
  at.y = (-top * p3.z - p3.y) / (e[5] + top * e[6]) + (HILL - 2) * SMALL;
}
/** Is this point of the screen on it? */
export function towerAt(x, y) {
  if (!far?.parent || !far.visible) return false;
  const on = (h) => {
      p3.set(far.position.x, far.position.y + h * SMALL, far.position.z).project(lens);
      return [((p3.x + 1) / 2) * world.width, ((1 - p3.y) / 2) * world.height, p3.z];
    },
    [a, b] = [on(3), on(27)];
  return a[2] < 1 && y < a[1] && y > b[1] - 8 && Math.abs(x - a[0]) < Math.max(22, (a[1] - b[1]) * 0.24);
}

const FLAMES = `
  uniform float t; uniform float force; varying vec2 v;
  float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec2 p = vec2(v.x * 7.0, v.y * 2.6 - t * 0.55);
    float a = n(p + n(p * 1.7 + t * 0.2) * 1.4) * 0.65 + n(p * 2.3 - vec2(0, t * 0.5)) * 0.35;
    float edge = smoothstep(0.0, 0.3, v.x) * smoothstep(1.0, 0.7, v.x), top = 1.0 - smoothstep(0.15, 1.0, v.y + (1.0 - a) * 0.35);
    float k = smoothstep(0.24, 0.8, a) * top * edge + (1.0 - smoothstep(0.0, 0.3, v.y)) * edge * 0.5;
    vec3 c = mix(vec3(0.17, 0.03, 0.42), vec3(0.72, 0.42, 1.0), smoothstep(0.3, 0.95, a * (0.75 + force * 0.6)));
    gl_FragColor = vec4(c, clamp(k * (0.82 + force * 0.6), 0.0, 0.97));
  }`;
const uniforms = { uB, uG, t: { value: 0 }, force: { value: 0 } };
let sheet = null;
/** Two curtains of it, one behind the other, right across each road. */
export function veil() {
  const g = new T.Group();
  sheet ??= new T.ShaderMaterial({ uniforms, vertexShader: bentVertex, fragmentShader: FLAMES, transparent: true, depthWrite: false, side: T.DoubleSide });
  for (const [x, y] of veils())
    for (const [dx, w, h] of [[0, 10.4, 5.2], [1.5, 13, 6.6]]) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), sheet);
      m.rotation.y = Math.PI / 2 + (dx ? 0.12 : -0.08);
      m.position.set(x + dx, h / 2 - 0.05, y);
      m.renderOrder = 3 - dx;
      m.userData.t = "aller:aura:" + (y - 1);
      g.add(m);
    }
  return g;
}

// ───────── Whoever comes too close ─────────

const BACK = 850;
let shove = null,
  was = null;
/** Pushed back: nothing else moves my villager meanwhile. */
export const repelled = () => !!shove;
export function repel(tell) {
  const { me } = world;
  if (shove) return;
  me.path = null;
  const way = wayOf(me.y),
    to = [world.bounds.x1 - 5.2, clamp(me.y, way - 0.4, way + 1.2)];
  shove = { t0: now(), from: [me.x, me.y], to, tell };
  me.a = Math.PI / 2;
  playAura();
  burst(now(), me.x + 1.1, 1.1, me.y + 0.5, { n: 34, colors: ["#b98bff", "#7a4bd0", "#e2d3ff"], wide: 1.3, up: 0.8, fall: 1.4, life: 1.1, size: 0.2 });
  // One sees what is beyond.
  was ??= { a: target.a, p: target.p, d: target.d, u: target.u, scene: world.scene };
  Object.assign(target, { a: Math.atan2(me.y - woodsAt()[1] + 24, FAR) - Math.PI / 2, p: 0.12, d: isPhone() ? 24 : 21, u: isPhone() ? 4 : 5.2, follow: true });
}
export function auraLife(t) {
  const { me, scene } = world;
  if (scene.t != "village") {
    shove = was = null;
    uniforms.force.value = 0;
    return;
  }
  if (!still) uniforms.t.value = (t / 1000) % 1000;
  const near = clamp(1 - Math.hypot(me.x - world.bounds.x1, me.y - wayOf(me.y)) / 9, 0, 1);
  uniforms.force.value += ((shove ? 1.6 : near) - uniforms.force.value) * 0.08;
  if (shove) {
    const u = clamp((t - shove.t0) / (still ? 1 : BACK), 0, 1),
      e = 1 - (1 - u) ** 3;
    me.x = shove.from[0] + (shove.to[0] - shove.from[0]) * e;
    me.y = shove.from[1] + (shove.to[1] - shove.from[1]) * e;
    me.up = Math.sin(Math.PI * Math.min(1, u * 1.6)) * 0.55;
    if (u >= 1) {
      const { tell } = shove;
      shove = null;
      me.up = 0;
      tell();
    }
  } else if (was && Math.hypot(me.x - world.bounds.x1, me.y - wayOf(me.y)) > 9) {
    // Back towards the houses, one sees them as before.
    Object.assign(target, { a: was.a, p: was.p, d: was.d, u: was.u });
    was = null;
  }
}
