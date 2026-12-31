import { park } from "./bike";
import { AT_HOME } from "../domain/whereabouts";
import { dress, leaveStage, stand, turnTo } from "./actors";
import { GAMES } from "../domain/playground";
import { HOWS } from "../domain/spot";
import { now } from "./bricks";
import { overheard } from "./antics";
import { armed, sheathe, strikes } from "./fencing";
import { rushing } from "./playthings";
import { shown } from "./shown";
import { bare, figure, skating } from "./skating";
import { world } from "./state";

/** The others where they really are: their own page says each of their steps (core/presence/link.ts), mine follows them. */

/** This scene, named the same way on every page. */
export function sceneName() {
  const { t, i, up } = world.scene;
  if (world.me?.aboard != null) return "train";
  if (t == "home") return "home:" + world.homes[i]?.id + (up ? ":1" : "");
  // A room by its name: there may be one more of them on another page.
  if (t == "salle") return "salle:" + i;
  if (t == "livres") return world.scene.maze ? "livres:dedale" : "livres";
  return t == "musee" ? "musee:" + (i < 0 ? i : world.rooms[i]?.id) : t;
}
const spotOf = (q) => world.spots.get(q.id);
/** Is their villager led by themselves? Otherwise it lives its own life. */
export const isLed = (q) => !!q.id && q != world.me && world.spots.has(q.id);
export const isHere = (q) => spotOf(q)?.s == sceneName();
/** The place that goes with it, for those who only look at the village from afar. */
export const cornerOf = (q) => {
  const s = spotOf(q)?.s;
  return s ? (s.startsWith("home:") ? AT_HOME : s.startsWith("salle:") ? s.slice(6) : /^(agora|musee|livres)/.test(s) ? "fete" : null) : q.corner;
};

/** What they are doing on the spot: sitting, reading. */
const settleAs = (q, { pose, how, a, up }) => {
  if (how == "velo") pose = null;
  if (q.bike && how != "velo") park(q);
  q.bike = how == "velo";
  const game = pose && GAMES[how] ? how : null;
  // Still at the same game: it goes on, it doesn't start again.
  if (game && q.job?.how.game == game) return;
  q.job = pose ? { o: { k: "" }, how: game ? { pose: "look", game, since: now() } : { pose: how ?? pose }, cell: [Math.round(q.x), Math.round(q.y)], a, on: true, until: Infinity } : null;
  q.up = up;
};
/** What they carry shows from now on, and what they have just done with it. */
function gearUp(q, { gear = null, act }, was) {
  if (q.gear != gear) {
    if (q.gear == "patins") bare(q);
    if (q.gear == "epee") sheathe(q);
    q.gear = gear;
  }
  if (was && act && act.n != was.act?.n) (gear == "patins" ? figure : strikes)(q, act.k);
}
/** On stage, exactly there. */
export function appear(q) {
  const s = spotOf(q);
  Object.assign(q, { x: s.x, y: s.y, a: s.a, path: null, job: null, rest: undefined, off: false, trail: [], facing: s.a });
  settleAs(q, s);
  gearUp(q, s);
  if (!world.cast.includes(q)) world.cast.push(q);
  dress(q);
  stand(q);
}
export function vanish(q) {
  gearUp(q, {});
  leaveStage(q);
  world.cast = world.cast.filter((z) => z != q);
}

/** What has just been told of them. True when someone changed scene: who is on stage must be looked at again. */
export function hearSpots(list, all) {
  let doors = false;
  if (all) for (const id of world.spots.keys()) if (!(id in list)) doors = world.spots.delete(id);
  for (const [id, spot] of Object.entries(list)) {
    const was = world.spots.get(id);
    if (spot) world.spots.set(id, spot);
    else world.spots.delete(id);
    if (was?.s != spot?.s) doors = true;
    else if (spot && spot.s == sceneName()) {
      const q = world.cast.find((z) => z.id == id);
      if (q) {
        (q.trail ??= []).push(spot);
        gearUp(q, spot, was);
      }
      if (q && spot.how && spot.how != was.how) overheard(q, spot);
    }
  }
  return doors;
}

/** Further than that, they are put there at once (a page that had been hidden). */
const FAR = 12;
/** One is always this far behind them, in ms: long enough for the next step to have come. */
const BEHIND = 350;
/** Follows them, evenly; true while they walk. */
export function shadow(q, dt) {
  const { trail } = q;
  if (!trail?.length) return false;
  // They have said where they get off: here they still have to get there.
  if (rushing(q)) return false;
  let left = 0,
    [x, y] = [q.x, q.y];
  for (const p of trail) {
    left += Math.hypot(p.x - x, p.y - y);
    [x, y] = [p.x, p.y];
  }
  const last = trail[trail.length - 1];
  if (left > FAR) {
    Object.assign(q, { x: last.x, y: last.y, a: last.a, trail: [] });
    settleAs(q, last);
    return false;
  }
  if (left > 0.02 && q.job) settleAs(q, { ...last, pose: null, up: 0 });
  let d = Math.max(0.0022, left / BEHIND) * dt;
  while (d > 0 && trail.length) {
    const p = trail[0],
      dx = p.x - q.x,
      dy = p.y - q.y,
      l = Math.hypot(dx, dy);
    if (l > 0.03) turnTo(q, Math.atan2(dx, dy), dt);
    if (l <= d) {
      [q.x, q.y] = [p.x, p.y];
      trail.shift();
      d -= l;
      if (!trail.length) settleAs(q, p);
      else if ((p.how == "velo") != !!q.bike) settleAs(q, { ...p, pose: null });
    } else {
      q.x += (dx / l) * d;
      q.y += (dy / l) * d;
      d = 0;
    }
  }
  if (!trail.length) q.facing = last.a;
  return left > 0.05;
}
/** Once there, they look where they look. */
export function face(q, dt) {
  if (q.facing === undefined || q.trail?.length) return;
  turnTo(q, q.facing, dt);
}

const EVERY = 250;
let next = 0;
let told = "";
/** What the club must know of me, when it has changed; null otherwise. */
export function mySpot(t) {
  if (t < next || !world.me || world.scene.t == "band") return null;
  // At a game, where one looks comes from the game: a turn on the roundabout isn't news at every moment.
  const { x, y, a, up, job } = world.me,
    how = world.me.bike ? "velo" : job?.on ? (job.how.game ?? job.how.pose) : null,
    r = (v, n) => Math.round(v * n) / n,
    gear = skating() ? "patins" : armed() ? "epee" : null,
    act = gear && shown(),
    spot = { s: sceneName(), x: r(x, 100), y: r(y, 100), a: job?.how.game ? 0 : r(a % (Math.PI * 2), 10), up: gear ? 0 : r((world.scene.t == "livres" ? world.me.h : 0) + (up || 0), 100), pose: HOWS[how] ?? how, ...(HOWS[how] ? { how } : {}), ...(gear ? { gear } : {}), ...(act ? { act } : {}) },
    key = JSON.stringify(spot);
  if (key == told) return null;
  told = key;
  next = t + EVERY;
  return spot;
}
/** The page has just come back: it is said again. */
export const sayAgain = () => (told = "");
