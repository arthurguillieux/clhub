import { AGAIN, BYE, HALT, HELLO, HURRY, PROFESSOR, STILL_HERE, VISIT, YOU_MAY, atSouthGate, roadOf } from "../domain/south";
import { AGORA_DOOR } from "../domain/square";
import { enter, leaveStage, say, walk } from "./actors";
import { now } from "./bricks";
import { professor } from "./people";
import { REST, isPhone, target } from "./space";
import { world } from "./state";

/**
 * The professor who stops whoever goes south, brings them back to the Agora and shows them round it. The scene is
 * written as it is played (`meets`), one step waiting for the other; my villager follows until it ends. The page shows
 * what he says (ui/Talk.tsx) and tells what is answered.
 */

/** What the page and the stage do for him: show his words, change scene, frame the hall again, say where a corner is seen from. */
let page = null;
export const hearProfessor = (p) => (page = p);

/** He has shown me round already, on this device. */
const KNOWN = "clhub-saule";
const known = () => {
  try {
    return !!localStorage.getItem(KNOWN);
  } catch {
    return false;
  }
};

let him = null;
let play = null;
let wait = null;
let heard = null;
/** He himself moves us to the Agora: it isn't me who leaves. */
let moving = false;
/** I follow him: nothing else moves my villager. */
export const led = () => !!play;

const after = (ms) => {
  const t = now() + ms;
  return () => now() >= t;
};
const arrived = (...all) => () => all.every((q) => !q.path);
const towards = (q, z) => (q.a = Math.atan2(z.x - q.x, z.y - q.y));
const face = () => {
  towards(him, world.me);
  towards(world.me, him);
};
/** He says it, and waits for what is chosen. */
function* asks(text, ...choices) {
  heard = null;
  page.talk({ name: PROFESSOR, text, choices: choices.length ? choices : [{ t: "suite", n: "Suite" }] });
  yield () => heard;
  return heard;
}

/** Both of us in the picture, above what he says; `look`: what he shows, further on. */
const frame = (d, look) => {
  const at = [him, world.me].map((q) => (q.path?.length ? { x: q.path.at(-1)[0], y: q.path.at(-1)[1] } : q)),
    [x, y] = ["x", "y"].map((k) => (at[0][k] + at[1][k]) / 2 + 0.5);
  Object.assign(target, { x: look ? x * 0.65 + look.x * 0.35 : x, y: (look ? y * 0.85 + look.y * 0.15 : y) + (isPhone() ? 4.4 : 2.6), d: isPhone() ? d + 1 : d, p: look?.p ?? 0.52, follow: false });
};
function* meets() {
  const { me } = world,
    again = known();
  me.path = null;
  say(me, "❗", 1500);
  yield after(650);
  him = { id: "saule", npc: 1, n: PROFESSOR, make: professor, o: {}, x: 0, y: 0, a: 0, pace: 0.0088 };
  enter(him, Math.round(me.x), Math.round(me.y) - 12);
  walk(him, Math.round(me.x), Math.round(me.y) - 2);
  const was = { d: target.d, p: target.p };
  Object.assign(target, { d: Math.min(target.d, isPhone() ? 17 : 14), p: 0.5, follow: true });
  yield arrived(him);
  him.pace = 0;
  face();
  yield after(250);
  const home = { t: "retour", n: "Rentrer au village" };
  let said = null;
  if (world.builder) said = yield* asks(YOU_MAY, { t: "visite", n: "Écouter le discours" }, { t: "sud", n: "Aller vers la route du sud" }, home);
  else if (again) said = yield* asks(AGAIN, { t: "visite", n: "Refaire la visite" }, home);
  // Those who may go on have been told already: no « Halte ! ».
  if (world.builder ? said == "visite" : !again)
    for (const [i, text] of HALT.entries()) if (i || !world.builder) yield* asks(text, { t: "suite", n: i == HALT.length - 1 ? "Suivre le professeur" : "Suite" });
  page.talk(null);
  if (said == "sud") return page.go({ t: "sud" });
  Object.assign(target, was, { follow: true });
  if (said == "retour") {
    walk(me, roadOf(me.x), Math.round(me.y) - 9);
    yield arrived(me);
    return part(HURRY);
  }
  // Up the avenue, he ahead, I behind him.
  walk(him, ...page.place("place").him);
  yield after(500);
  walk(me, ...page.place("place").me);
  yield arrived(him, me);
  frame(page.place("place").d, page.place("place"));
  face();
  yield after(500);
  const skip = { t: "passer", n: "Passer la visite" };
  let on = (yield* asks(HELLO, { t: "suite", n: "D'accord" }, skip)) != "passer";
  for (const { at, text, out } of on ? VISIT : []) {
    page.talk(null);
    if (!out && world.scene.t == "village") {
      // The square is done: up the steps, and in.
      walk(him, AGORA_DOOR[0] - 1, AGORA_DOOR[1]);
      yield after(300);
      walk(me, ...AGORA_DOOR);
      yield arrived(him, me);
      moving = true;
      page.go({ t: "agora" });
      moving = false;
      enter(him, 12, 21);
      frame(15);
      face();
      yield after(700);
    }
    const p = page.place(at);
    walk(him, p.him[0], p.him[1]);
    yield after(300);
    walk(me, p.me[0], p.me[1]);
    frame(p.d, p);
    yield arrived(him, me);
    towards(me, { x: p.x, y: p.y });
    towards(him, me);
    if ((yield* asks(text, { t: "suite", n: "Suite" }, skip)) == "passer") {
      on = false;
      break;
    }
  }
  try {
    localStorage.setItem(KNOWN, "1");
  } catch {}
  if (on) {
    page.talk(null);
    yield after(900);
    on = (yield* asks(STILL_HERE, { t: "suite", n: "Suite" }, skip)) != "passer";
  }
  if (on) yield* asks(BYE, { t: "suite", n: "Merci professeur" });
  part(on ? null : HURRY);
}
/** He goes back to his monsters, and I go where I like. */
function part(words) {
  page.talk(null);
  if (words) say(him, words, 3200);
  if (world.scene.t == "agora") {
    Object.assign(target, REST());
    page.fit();
    walk(him, 13, 24);
  } else walk(him, roadOf(him.x), Math.round(him.y) - 14);
  him.off = true;
}

export function callProfessor() {
  if (play || !world.me) return;
  play = meets();
  wait = null;
}
/** A few steps out of the village, whoever they are. */
export const metAtGate = () => world.scene.t == "village" && atSouthGate(world.me.x, world.me.y, world.bounds.y1);

/** Each picture: the next step, once the one before is over. */
export function professorLife() {
  if (!play || (wait && !wait())) return;
  const { value, done } = play.next(heard);
  wait = value;
  if (done) play = null;
}
export function answerProfessor(t) {
  heard = t;
}
/** The scene has changed, or the page: he doesn't stay behind. */
export function dismissProfessor() {
  if (moving) return;
  if (play) page.talk(null);
  play = wait = null;
  if (him) leaveStage(him, true);
  world.cast = world.cast.filter((q) => q != him);
  him = null;
}
