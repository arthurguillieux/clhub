import * as T from "three";
import { AT_GATE, deepIn, LOST_AT, mistAt } from "../domain/woods";
import { stand } from "./actors";
import { clamp, pick } from "./bricks";
import { byAGrove } from "./grove";
import { lens, target, view } from "./space";
import { world } from "./state";
import { air } from "./sun";
import { openTrees } from "./woods";

/**
 * The mist at the edge of the Lost Woods (domain/woods.ts). It costs the picture nothing: the air of the village thickens around
 * me, and a pale sheet over the canvas ends the work. Deep enough, one finds oneself in front of the way in, as if one had come out of it.
 */

const LOST = [
  "😵‍💫 Mais… j'allais tout droit !",
  "🌫️ Je suis sûr d'avoir déjà vu cet arbre.",
  "🤔 Attends. Je connais cette porte, non ?",
  "🍂 Combien de temps j'ai marché ?",
  "👀 Personne n'a rien vu, d'accord ?",
  "🧭 Ma boussole tourne en rond. Moi aussi.",
];
export const sheet = document.createElement("div");
sheet.className = "vg-mist";
sheet.hidden = true;

const pale = new T.Color(),
  clear = new T.Color();
let k = 0,
  of = null,
  said = null,
  shown = -1;
let was = false;
const chest = new T.Vector3();
const smooth = (u) => u * u * (3 - 2 * u);

/** `lost`: called once I am in front of the way in, to let go of what I was doing and say something. */
export function mistLife(dt, lost) {
  const { me, scene, edit } = world,
    here = scene.t == "village" && !edit && !!me && world.cast.includes(me),
    want = here ? mistAt(me.x, me.y) : 0;
  if (scene.t != "village") k = 0;
  // It comes quickly, and clears slowly.
  else k += (want - k) * Math.min(1, dt * (want > k ? 0.0032 : 0.0013));
  if (k < 0.004 && !want) k = 0;
  world.mist = k;
  const near = here && (deepIn(me.x, me.y) > -5 || byAGrove(me.x, me.y));
  if (near || was) openTrees(near, near && chest.set(me.x + 0.5, (me.base || 0) + 1, me.y + 0.5).applyMatrix4(lens.matrixWorldInverse));
  was = near;
  if (here && k > 0.965 && deepIn(me.x, me.y) >= LOST_AT - 0.3) comeOut(lost);
  const o = Math.round(smooth(clamp((k - 0.25) / 0.7, 0, 1)) * 100) / 100;
  if (o == shown) return;
  shown = o;
  sheet.hidden = !o;
  sheet.style.opacity = o;
  sheet.dataset.night = air().lit ? 1 : "";
}
/** In front of the way in, my back to it, and those who follow me too. The view comes along at once: nothing of it shows through the mist. */
function comeOut(lost) {
  const { me } = world,
    [x, y] = AT_GATE,
    [dx, dy] = [x - me.x, y - me.y];
  for (const q of world.cast) {
    if (q != me && !(q.dog && q.home == me.home && Math.hypot(q.x - me.x, q.y - me.y) < 14)) continue;
    [q.x, q.y] = q == me ? [x, y] : [x + 1, y + 1];
    q.path = null;
    q.a = Math.PI / 2;
    stand(q);
  }
  for (const v of [view, target]) {
    v.x += dx;
    v.y += dy;
  }
  said = pick(LOST.filter((w) => w != said));
  lost(said);
}
/** The air of the scene, each time the camera has been set. */
export function thicken(fog, d) {
  if (of != fog) {
    of = fog;
    clear.copy(fog.color);
  }
  if (!k) return void fog.color.copy(clear);
  const u = smooth(clamp(k * 1.25, 0, 1));
  pale.set(air().lit ? "#5d7c86" : "#d9e8e2");
  fog.color.copy(clear).lerp(pale, u);
  fog.near += (d - 9 - fog.near) * u;
  fog.far += (d + 5 - fog.far) * u;
}
