import * as T from "three";
import { ROOM } from "../domain/house";
import { PLOT } from "../domain/lots";
import { clamp, uB } from "./bricks";
import { world } from "./state";

/** The 3D space and the eye that looks at it. `target` is where the camera is asked to be, `view` where it is: it glides from one to the other. */
export const space = new T.Scene();
export const lens = new T.PerspectiveCamera(28, 1, 0.5, 400);
/** `u`: how much higher than usual one looks. */
export const view = { x: 21, y: 21, d: 80, a: 0.78, p: 0.66, u: 0, ox: 0, oy: 0 };
export const target = { x: 21, y: 21, d: 80, a: 0.78, p: 0.66, u: 0, follow: false };

const isBand = () => world.scene.t == "band";
export const isPhone = () => world.width <= 640;
/** How far the picture is pushed aside so that a panel doesn't hide what matters. */
export const shift = () => (isBand() ? [0, 0] : world.inset);

/** How far back the camera must be for all these points to show. */
const distanceFor = (pts, x, y) => {
  const [ox, oy] = shift(),
    aw = Math.max(80, world.width / 2 - ox - 14),
    ah = Math.max(70, world.height / 2 - oy - (isPhone() ? 34 : 24)),
    f = world.height / 2 / Math.tan((lens.fov * Math.PI) / 360),
    sa = Math.sin(target.a),
    ca = Math.cos(target.a),
    sp = Math.sin(target.p),
    cp = Math.cos(target.p);
  let d = 0;
  for (const [a, b, z] of pts) {
    const u = a - x,
      v = b - y,
      xc = u * ca - v * sa,
      g = u * sa + v * ca,
      yc = z * cp - g * sp,
      zb = z * sp + g * cp;
    d = Math.max(d, (f * Math.abs(xc)) / aw + zb, (f * Math.abs(yc)) / ah + zb);
  }
  return d;
};

/** What there is to see of the scene: x0, y0, x1, y1, height. */
export const extent = () => {
  if (world.scene.t == "village" && world.edit) {
    const [x, y] = world.lots[world.homes.findIndex((h) => h.who.includes(world.me.id))];
    return [x, y, x + PLOT, y + PLOT, 2.4];
  }
  if (world.scene.t == "village") return [world.bounds.x0 + 1, world.bounds.y0 + 1, world.bounds.x1 - 1, world.bounds.y1 - 1, 1];
  const more = world.stage.big ?? [];
  const w = Math.max(world.stage.w, ...more.map((a) => (a[0] + 1) * ROOM)),
    h = Math.max(world.stage.h, ...more.map((a) => (a[1] + 1) * ROOM));
  const [x, y] = [0, 1].map((n) => Math.min(0, ...more.map((a) => a[n] * ROOM)));
  return [x, y, w, h, world.scene.t == "agora" ? 9 : world.scene.t == "musee" ? 4 : world.scene.t == "salle" ? 3.4 : 2.6];
};
/** How the Agora is looked at: straight ahead from its door, high enough to see its vault. */
export const REST = () => ({ a: 0, p: isPhone() ? 0.36 : 0.4, u: isPhone() ? 4.6 : 2.5 });
const hallDistance = () => clamp((31 * 1.6 * world.height) / world.width, 29, 46);
export const wholeDistance = () => {
  if (world.scene.t == "agora") return hallDistance();
  const [x0, y0, x1, y1, z] = extent();
  const corners = [0, z].flatMap((h) => [
    [x0, y0, h],
    [x1, y0, h],
    [x0, y1, h],
    [x1, y1, h],
  ]);
  return distanceFor(corners, (x0 + x1) / 2, (y0 + y1) / 2);
};

/** The height of ground the band shows, in cells; and how high the camera looks. */
export const bandHeight = () => {
  const { width, height, stage, band } = world;
  return isPhone()
    ? clamp((2 * Math.max(band.cx, (stage.w ?? 0) - band.cx) * height) / width, 12.2, 21)
    : clamp(((stage.w ?? 0) * height) / width, 12.2, 14.4);
};
export const bandWidth = () => (bandHeight() * world.width) / world.height;
export const lookHeight = () => (!isBand() ? 0.8 : isPhone() ? bandHeight() * 0.3 : 3.75);

/** Frames the whole scene; on a phone, where it would be tiny, follows me instead. */
export function fit() {
  target.follow = false;
  if (isBand()) {
    const seen = bandWidth(),
      { cx } = world.band;
    target.d = bandHeight() / 2 / Math.tan((lens.fov * Math.PI) / 360);
    target.x = isPhone() ? cx : seen < world.stage.w - 4 ? cx - Math.max(0, 8 - seen * 0.18) : world.stage.w / 2;
    target.y = 6;
    target.a = 0;
    target.p = 0.15;
    return;
  }
  // A corridor too long to be seen whole: one walks along it.
  if (world.stage.along) return void Object.assign(target, { d: world.stage.along[+isPhone()], x: world.me.x + 0.5, y: world.me.y + 0.5, follow: true });
  if (world.stage.eye) return void Object.assign(target, world.stage.eye(), { x: world.me.x + 0.5, y: world.me.y + 0.5, follow: true });
  if (world.stage.frame) return void Object.assign(target, world.stage.frame());
  if (world.scene.t == "agora" && !isPhone()) return void Object.assign(target, { d: hallDistance(), x: 13, y: 10 });
  const [x0, y0, x1, y1] = extent(),
    d = wholeDistance(),
    { t } = world.scene,
    far = t == "bois" || t == "sud" || t == "est",
    most = t == "village" ? (isPhone() ? 52 : 140) : t == "agora" ? 27 : t == "musee" ? 46 : far ? (isPhone() ? 21 : 24) : 27;
  if (d <= most || world.edit || (!isPhone() && t != "village" && !far)) return void Object.assign(target, { d, x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
  target.d = isPhone() || far ? most : 62;
  target.x = world.me.x + 0.5;
  target.y = world.me.y + 0.5;
  target.follow = true;
}
export const isFit = () => isBand() || (!target.follow && target.d >= wholeDistance() * 0.75);
export const lookAt = (x, y, d) => Object.assign(target, { x, y, d, follow: false });
/** There at once, without gliding. */
export const snap = () => {
  for (const k of ["x", "y", "d", "a", "p", "u"]) view[k] = target[k];
  [view.ox, view.oy] = shift();
};

/** From the space to the screen (-1 to 1), the bend of the horizon included. */
export const project = (v) => {
  v.applyMatrix4(lens.matrixWorldInverse);
  const q = Math.max(0, -v.z - uB.value.x);
  v.y -= uB.value.y * q * q;
  return v.applyMatrix4(lens.projectionMatrix);
};
