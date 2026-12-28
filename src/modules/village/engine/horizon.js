import * as T from "three";
import { WAYS } from "../domain/lots";
import { roadOf } from "../domain/south";
import { Batch, MAT, rand, shade, uB, uG, shine } from "./bricks";
import { hotel, laboratory, station } from "./southroad";
import { lens } from "./space";
import { world } from "./state";
import { air } from "./sun";

/**
 * What stands on the horizon, seen from the village: to the east the tower (aura.js), to the south the other town. The
 * mist would leave nothing of what is that far, and the ground that bends would hide it: they have their own haze, painted
 * on, and stand wherever the ground ends from where one looks.
 */

/** How much of their colours the air takes: a bright sky would leave them none. */
export const haze = () => (air().lit ? 0.47 : 0.24);
/** Their materials: those of everything else, without its mist. */
const clear = {};
/** By name: { g, small, lift, low, high }; `lift`: how high it stands over that line, `low` to `high`: where it can be touched. */
const standing = {};
export function standFar(name, g, x, y, how) {
  g.position.set(x, 0, y);
  g.scale.setScalar(how.small);
  g.traverse((o) => {
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = false;
    o.raycast = () => {};
    if (!o.material) return;
    const { uuid } = o.material;
    if (!clear[uuid]) {
      clear[uuid] = o.material.clone();
      if (o.isMesh) {
        clear[uuid].fog = false;
        clear[uuid].onBeforeCompile = o.material == MAT.m ? (s) => shine(s) : () => {};
      } else clear[uuid].uniforms = { ...o.material.uniforms, uB: { value: new T.Vector2(900, 0) } };
      clear[uuid].userData.kept = true;
    }
    o.material = clear[uuid];
  });
  standing[name] = { g, ...how };
  return g;
}
/** Paints that haze over everything that doesn't shine by itself; from that far, nobody sees what it is made of. */
function veiled(g, k) {
  const hor = new T.Color(air().hor).toArray();
  g.traverse((o) => {
    if (!o.isMesh || o.material == MAT.on) return;
    o.material = MAT.m;
    const { array, itemSize, normalized } = o.geometry.attributes.color,
      whole = !normalized ? 1 : array instanceof Uint8Array ? 255 : 65535;
    for (let i = 0; i < array.length; i += itemSize) for (let j = 0; j < 3; j++) array[i + j] += (hor[j] * whole - array[i + j]) * k;
  });
  return g;
}

const p3 = new T.Vector3();
/** Once the camera is placed, and before anything is drawn. */
export function farLife() {
  for (const { g, small, lift } of Object.values(standing)) {
    if (!g.parent) continue;
    g.visible = world.scene.t == "village" && !uG.value.z;
    if (!g.visible) continue;
    const { position: at } = g,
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
    at.y = (-top * p3.z - p3.y) / (e[5] + top * e[6]) + lift * small;
  }
}
/** What stands far away at this point of the screen: its name. */
export const farAt = (x, y) =>
  Object.keys(standing).find((name) => {
    const { g, small, low, high, wide = 0.24 } = standing[name];
    if (!g.parent || !g.visible) return false;
    const on = (h) => {
        p3.set(g.position.x, g.position.y + h * small, g.position.z).project(lens);
        return [((p3.x + 1) / 2) * world.width, ((1 - p3.y) / 2) * world.height, p3.z];
      },
      [a, b] = [on(low), on(high)];
    return a[2] < 1 && y < a[1] && y > b[1] - 8 && Math.abs(x - a[0]) < Math.max(22, (a[1] - b[1]) * wide);
  });

// ───────── The other town ─────────

const FAR = 114,
  SMALL = 0.54;
/** Its hill, from the square down: how far, and how high there. */
const SLOPE = [[13, 0], [20, -2], [31, -6], [44, -11.5]];
const heightAt = (r) => {
  const i = SLOPE.findIndex(([d]) => r <= d);
  if (i <= 0) return i ? SLOPE.at(-1)[1] : 0;
  const [[a, u], [b, v]] = [SLOPE[i - 1], SLOPE[i]];
  return u + ((v - u) * (r - a)) / (b - a);
};
/** Two roads leave the village; further on they are one, that winds up to its square. */
const ROADS = [
  [[-16, -41], [-11, -35], [-3, -31], [5, -27.5], [7.5, -23.5], [2, -19.5], [-4.5, -16.5], [-3, -12.5], [0, -8], [0, -3]],
  [[13, -42], [10.5, -36], [8, -31.5], [5, -27.5]],
].map((bends) => new T.CatmullRomCurve3(bends.map(([x, y]) => new T.Vector3(x, 0, y)), false, "centripetal").getSpacedPoints(bends.length * 6).map((p) => [p.x, p.z]));
/** The town at the end of the southern road, as one guesses it from here: its road, three roofs, and a few lamps. */
export function farTown() {
  const b = new Batch(),
    m = air(),
    snow = !!m.snow,
    lawn = snow ? "#cdd5f2" : m.g,
    road = snow ? "#6f6078" : shade(m.rd, 0.92);
  world.seed = 79;
  for (let i = 1; i < SLOPE.length; i++) {
    const [[r, z], [R, Z]] = [SLOPE[i - 1], SLOPE[i]];
    b.cyl(0, 0, Z, r, R, z - Z, shade(lawn, 1.02 - i * 0.05), "m", 40);
  }
  const onRoad = (x, y) => ROADS.some((way) => way.some(([a, c]) => Math.hypot(a - x, c - y) < 2.6));
  for (const way of ROADS)
    way.slice(1).forEach(([x, y], i) => {
      const [u, v] = way[i],
        l = Math.hypot(x - u, y - v) || 1,
        // Wider than it would be: from the village, one guesses it.
        [p, q] = [(-(y - v) / l) * 1.15, ((x - u) / l) * 1.15],
        at = (a, c) => [a, c, heightAt(Math.hypot(a, c)) + 0.22];
      b.poly([at(u + p, v + q), at(x + p, y + q), at(x - p, y - q), at(u - p, v - q)], road).poly([at(u - p, v - q), at(x - p, y - q), at(x + p, y + q), at(u + p, v + q)], road);
    });
  b.cyl(0, -1, 0, 6.5, 6.6, 0.16, road, "m", 30);
  // They all look towards us.
  b.at(0, 5, 0, 2, 1.55, () => hotel(b, -3, -1.8, m));
  b.at(9.4, 0.5, 0, 2, 1.4, () => station(b, -2.5, -2.2, m));
  b.at(-9.2, 0.5, 0, 2, 1.4, () => laboratory(b, -2, -2, m));
  for (let i = 0, n = 0; i < 900 && n < 120; i++) {
    const a = rand() * Math.PI * 2,
      r = 8 + rand() * 34,
      [x, y] = [Math.sin(a) * r, Math.cos(a) * r],
      s = 1.5 + rand() * 1.1;
    // Nothing in front of the three of them.
    if (onRoad(x, y) || (Math.abs(x) < 14.5 && y < 9 && y > -15)) continue;
    n++;
    const c = shade("#2f6b54", 0.8 + rand() * 0.35),
      z = heightAt(r) - 0.2;
    b.cyl(x, y, z, 0, s * 0.62, s * 1.3, c, "m", 7).cyl(x, y, z + s * 0.6, 0, s * 0.46, s * 1.1, shade(c, 1.15), "m", 7);
    if (snow) b.cyl(x, y, z + s * 1.05, 0, s * 0.27, s * 0.68, "#eef1ff", "m", 7);
  }
  // Its lamps, lit along the last bends when night comes.
  if (m.lit) {
    for (const i of [20, 29, 38, 47, 54]) {
      const [x, y] = ROADS[0][i],
        z = heightAt(Math.hypot(x, y));
      b.cyl(x + 1.7, y, z, 0.07, 0.1, 1.7, "#2b2638", "m", 6).sph(x + 1.7, y, z + 1.85, 0.24, "#ffd58a", "on", 1, 1, 1, 7).halo(x + 1.7, y, z + 1.85, 4.2, "#a8742c");
    }
    b.halo(0, -2, 2.5, 26, "#3d2f1c");
  }
  return standFar("town", veiled(b.group(), haze() + 0.1), (WAYS[0] + WAYS[1] + 3) / 2, world.bounds.y1 + FAR, { small: SMALL, lift: 9, low: -4, high: 9, wide: 0.9 });
}
/** Where one goes when it is touched: a few steps out, on the nearest road. */
export const towardsTown = () => "walk:" + [roadOf(world.me.x) + 1, world.bounds.y1 + 4];
