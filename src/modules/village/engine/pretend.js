import { COSTUMES, costumeOf } from "../domain/costumes";
import { say } from "./actors";
import { pick, still } from "./bricks";
import { world } from "./state";

/** A child in a costume (domain/costumes.ts) is who they are dressed as: a word now and then, and the gesture that goes with it. */

/** What a child wears now: old enough to go about alone, old enough to dress up. */
export const worn = (kid) => {
  const cos = kid.alone && !kid.baby ? costumeOf(kid.id, Date.now()) : null;
  return cos === null ? kid.look : { ...kid.look, cos };
};
/** Changes when some child changes. */
export const costumes = () => world.homes.flatMap((h) => h.kids.map((k) => (k.alone && !k.baby ? costumeOf(k.id, Date.now()) : null))).join();
export const partOf = (q) => COSTUMES[q.o?.cos];

const LASTS = 1500;
/** An arm at rest is a little away from the body (people.js). */
const ASIDE = 0.13;
const smooth = (u) => u * u * (3 - 2 * u);
/** 0 → 1 → 0 over the gesture, quick to come. */
const swell = (u) => smooth(Math.min(1, u / 0.25)) * smooth(Math.min(1, (1 - u) / 0.3));
/** How far each arm goes up, the right one aside (the head is large), how high one hops, at each moment of the gesture. */
const GESTURES = [
  // Strikes from above, then across.
  (u, k) => ({ r: -k * (1.7 + Math.cos(u * Math.PI * 4) * 1.1), l: -k * 0.7, side: k * 0.7, up: 0 }),
  // The hammer up to the sky, that trembles.
  (u, k) => ({ r: -k * (2.15 + Math.sin(u * 40) * 0.06), l: k * 0.35, side: k * 0.95, up: 0 }),
  // A leap, both arms thrown forward.
  (u, k) => ({ r: -k * 1.55, l: -k * (u > 0.45 ? 1.55 : 0.2), side: 0, up: Math.max(0, Math.sin((u / 0.7) * Math.PI)) * 0.45 * (u < 0.7 ? 1 : 0) }),
];
export function pretend(q, t) {
  const part = partOf(q);
  if (!part) return;
  q.plays ??= t + 3000 + Math.random() * 16_000;
  if (t > q.plays) {
    q.plays = t + 18_000 + Math.random() * 22_000;
    const near = Math.hypot(q.x - world.me.x, q.y - world.me.y) < 15;
    // Not over someone's words, nor on the slide.
    if (near && !q.job && !q.sayT && !(q.dance > t)) {
      say(q, pick(part.alone), 2400);
      q.acts = still ? 0 : t;
    } else q.plays = t + 5000;
  }
  if (!q.acts) return;
  const u = (t - q.acts) / LASTS,
    { I, A } = q.g.userData;
  if (u >= 1 || q.job) return void ((q.acts = 0), (I.position.y = 0), (A[1].rotation.z = ASIDE));
  const { r, l, side, up } = GESTURES[q.o.cos](u, swell(u));
  A[1].rotation.x = r;
  A[1].rotation.z = ASIDE + side;
  A[0].rotation.x = l;
  I.position.y = up;
}
