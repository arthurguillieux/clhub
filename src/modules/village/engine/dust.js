import * as T from "three";
import { PUFF, clamp, linear, still } from "./bricks";
import { space } from "./space";

/** Soft dots in the air: snow, smoke, and what bursts for a second and is gone. */

/** `f(i)`: x, y, height, size, colour. */
export const dots = (n, mat, f) => {
  const g = new T.BufferGeometry(),
    p = [],
    s = [],
    c = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z, q, k] = f(i),
      l = linear(k);
    p.push(x, z, y);
    s.push(q);
    c.push(l.r, l.g, l.b);
  }
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("s", new T.Float32BufferAttribute(s, 1));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  const m = new T.Points(g, mat);
  m.frustumCulled = false;
  m.raycast = () => {};
  m.renderOrder = 4;
  space.add(m);
  return m;
};
export const gone = (m) => {
  if (m) {
    space.remove(m);
    m.geometry.dispose();
  }
  return null;
};

let bursts = [];
/** So many grains thrown from there: how wide, how high, how fast they fall, for how many seconds. */
export function burst(t, x, y, z, { n = 30, colors = ["#ffffff"], from = 0.3, wide = 1, up = 1, fall = 4, life = 1.4, size = 0.16 } = {}) {
  if (still) return;
  const m = dots(n, PUFF, (i) => [x, y, z, 0, colors[i % colors.length]]);
  const v = Array.from({ length: n }, () => {
    const a = Math.random() * 6.283,
      r = Math.sqrt(Math.random());
    return [Math.cos(a) * r, Math.sin(a) * r, Math.random(), size * (0.6 + Math.random() * 0.8)];
  });
  bursts.push({ m, v, t, x, y, z, from, wide, up, fall, life });
}
export function blowDust(t) {
  if (!bursts.length) return;
  bursts = bursts.filter((b) => {
    const s = (t - b.t) / 1000;
    if (s > b.life) return gone(b.m);
    const p = b.m.geometry.attributes.position,
      q = b.m.geometry.attributes.s;
    b.v.forEach(([a, c, u, size], i) => {
      p.setXYZ(i, b.x + a * (b.from + b.wide * s), Math.max(0.05, b.z + u * b.up * 0.5 + u * b.up * s - (b.fall / 2) * s * s), b.y + c * (b.from + b.wide * s));
      q.setX(i, size * clamp((b.life - s) * 3, 0, 1));
    });
    p.needsUpdate = q.needsUpdate = true;
    return true;
  });
}
export function sweepDust() {
  bursts.forEach((b) => gone(b.m));
  bursts = [];
}
