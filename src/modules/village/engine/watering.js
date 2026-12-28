import { canModel } from "./bag";
import { clamp, now, pick, still } from "./bricks";
import { say } from "./actors";
import { burst } from "./dust";
import { beside } from "./friends";
import { pour } from "./sound";
import { space } from "./space";
import { scrubTank } from "./tanks";
import { shout } from "./wildlife";
import { world } from "./state";
import { PLANTS } from "../domain/plants";
import { sizeOf } from "../domain/house";

/**
 * Watering a plant: I go beside it, the can tilts, the drops fall, and it stands up again. Slowly: that is the point.
 */

const POUR = 3600;
let can = null;
let perked = null;
let done = () => {};
export const hearWatering = (f) => (done = f);

const drop = () => {
  if (!can) return;
  space.remove(can.g);
  can.g.traverse((m) => m.geometry?.dispose());
  can = null;
};

/** The can in my hand, over what is there; `then`, once it is empty. */
function tilt(at, up, then) {
  const { me } = world,
    away = Math.hypot(at.x - me.x, at.y - me.y) || 1;
  can = { g: canModel(), t: now(), at, up, then, scene: world.scene.t, way: Math.atan2(at.x - me.x, at.y - me.y), ux: (at.x - me.x) / away, uy: (at.y - me.y) / away, next: 0 };
  me.pat = can.t + POUR;
  // Left alone, I would go about my own business: not with the can in my hand.
  me.rest = can.t + POUR + 2500;
  space.add(can.g);
  pour(POUR / 1000);
}
/** I go beside what grows there, and water it. */
export const waterThere = (at, up, then) => beside(at, () => can || tilt(at, up, then));

/** The plant `j` of the home I am in: watered when it is thirsty, admired when it isn't. False when it is no plant. */
export function tendPlant(j) {
  const h = world.homes[world.scene.i],
    o = h?.items[j];
  if (!o || !PLANTS[o.k]) return false;
  if (PLANTS[o.k].does) return scrubTank(j);
  const id = h.dry.get(j),
    [w, d] = sizeOf(o),
    at = { x: o.x + w / 2 - 0.5, y: o.y + d / 2 - 0.5 };
  beside(at, () => {
    if (can) return;
    const { me } = world;
    if (!id || !world.homes[world.scene.i]?.dry.has(j)) return say(me, pick(["Quelle belle plante 🌿", "Elle se plaît, ici.", "Tiens, une nouvelle feuille !"]), 2600);
    const up = o.k == "pothos" ? 1.95 : { monstera: 1.35, figuier: 1.45, oiseau: 1.3, palmier: 1.3 }[o.k] ?? 1.05;
    tilt(at, up, () => {
      shout({ ...at, up: Math.max(0, up - 0.75) }, pick(["🌿 Ahhh…", "🌱 Merci !", "💚"]), 2600);
      perked = { t: now(), x: at.x, y: at.y };
      done(h.id, id);
    });
  });
  return true;
}

/** Every moment: the can over the plant, and the plant that stands up again. */
export function wateringLife(t) {
  if (can) {
    const s = t - can.t,
      { me } = world;
    if (world.edit || world.scene.t != can.scene || me.path || !world.cast.includes(me)) drop();
    else if (s > (still ? 600 : POUR)) {
      const { at, up, then } = can;
      drop();
      burst(t, at.x + 0.5, at.y + 0.5, up - 0.2, { n: 18, colors: ["#8fe08a", "#fff3a8", "#bfeaff"], from: 0.15, wide: 0.5, up: 0.9, fall: 0.9, life: 1.8, size: 0.09 });
      then();
    } else {
      const lift = clamp(s / 500, 0, 1),
        tilt = clamp((s - 400) / 500, 0, 1) * clamp((POUR - s) / 400, 0, 1),
        x = at0(me.x, can.ux, lift),
        y = at0(me.y, can.uy, lift);
      can.g.position.set(x, can.up + 0.1 + (1 - lift) * -0.4 + (still ? 0 : Math.sin(t * 0.004) * 0.015), y);
      // Its spout is along x: towards the plant.
      can.g.rotation.set(0, can.way - Math.PI / 2, -tilt * 0.62, "YXZ");
      if (tilt > 0.7 && t > can.next) {
        can.next = t + 70;
        burst(t, x + can.ux * 0.4, y + can.uy * 0.4, can.up + 0.02, { n: 3, colors: ["#9fdcff", "#d6f1ff", "#6fc4f0"], from: 0.03, wide: 0.12, up: 0.15, fall: 3.2, life: 0.75, size: 0.055 });
      }
    }
  }
  if (perked) {
    const s = (t - perked.t) / 1000,
      j = world.homes[world.scene.i]?.items.findIndex((o) => PLANTS[o.k] && Math.abs(o.x + sizeOf(o)[0] / 2 - 0.5 - perked.x) < 0.1 && Math.abs(o.y + sizeOf(o)[1] / 2 - 0.5 - perked.y) < 0.1),
      g = world.scene.t == "home" && world.stage.G?.find((q) => q.userData.t == "it:" + j);
    if (g) g.scale.y = still || s > 1.4 ? 1 : 1 + Math.sin(s * 9) * 0.07 * Math.exp(-s * 2.6);
    if (s > 1.4) perked = null;
  }
}
const at0 = (v, u, lift) => v + 0.5 + u * 0.3 * lift;
