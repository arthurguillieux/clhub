import { Batch } from "./bricks";
import { bicycle } from "./centre";
import { world } from "./state";

/**
 * The bicycle: twice as fast as on foot, in the streets of the village and nowhere else. For now only the admins have one;
 * the others know its price (ui/places.ts › velos). Everyone sees who rides (domain/spot.ts › HOWS).
 */
const FASTER = 1.9;
const HIGH = 0.4;
let model = null;
const make = () => {
  if (!model) {
    const b = new Batch();
    bicycle(b, "#ffc933", 1.2);
    model = b.group();
    model.rotation.y = -Math.PI / 2;
  }
  return model.clone();
};

/** Gets on, or off; false when there is no bicycle to be had here. */
export function ride(yes) {
  const { me, scene, builder } = world;
  if (!me) return false;
  me.bike = !!yes && builder && scene.t == "village";
  if (!me.bike) park(me);
  return me.bike;
}
export const riding = () => !!world.me?.bike;
/** How much faster this one goes. */
export const speedOf = (q) => (q.bike ? FASTER : 1);

/** Off the bicycle: it is put away. */
export function park(q) {
  q.bike = false;
  const g = q.g?.userData;
  if (!g?.bike) return;
  q.g.remove(g.bike);
  g.bike = null;
  g.I.position.y = 0;
}
/** On it: seated, the legs going round when it moves. In place of the walk (actors.js › animate). */
export function pedal(q, moving, dt) {
  const { I, L, A } = q.g.userData;
  if (!q.g.userData.bike) q.g.add((q.g.userData.bike = make()));
  if (moving) q.turns = (q.turns || 0) + dt * 0.013;
  const s = Math.sin(q.turns || 0);
  I.visible = true;
  I.position.y = HIGH;
  I.rotation.set(0.12, 0, moving ? s * 0.03 : 0);
  L[0].rotation.x = -0.75 + s * 0.45;
  L[1].rotation.x = -0.75 - s * 0.45;
  for (const a of A) a.rotation.x = -1.15;
}
