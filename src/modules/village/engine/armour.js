import { say, turnTo } from "./actors";
import { Batch, clamp, now, shade, still } from "./bricks";
import { burst } from "./dust";
import { WOOD } from "./manor";
import { playArmour } from "./sound";
import { world } from "./state";

/** The armours of the museum. It serves no purpose whatsoever: one can get into them, by the top, and go for a walk. */

const NECK = 1.5,
  STEEL = "#8e99ab",
  DULL = shade(STEEL, 0.72);
/** On its plinth, its middle at (x, y); it is made of several pieces so that it can be put on. */
export function armour(x, y, i) {
  const stand = new Batch(),
    trunk = new Batch(),
    helm = new Batch(),
    eyes = new Batch(),
    legs = [-1, 1].map((s) => {
      const b = new Batch();
      b.cyl(0, 0, -0.52, 0.1, 0.12, 0.62, STEEL, "me", 12).sph(0, 0.06, -0.52, 0.13, DULL, "me", 0.9, 1.5, 0.6, 10).sph(0, 0.03, -0.16, 0.12, DULL, "me");
      const g = b.group();
      g.position.set(s * 0.15, 0.76, 0);
      return g;
    });
  stand.box(-0.42, -0.36, 0, 0.84, 0.72, 0.16, WOOD, "wv", 0.03);
  // The halberd stays there.
  stand.cyl(0.52, 0.14, 0.1, 0.025, 0.025, 2.35, WOOD, "m", 8).cyl(0.52, 0.14, 2.42, 0, 0.05, 0.34, STEEL, "me", 6).box(0.52, 0.12, 2.12, 0.26, 0.03, 0.26, STEEL, "me", 0.02);
  for (const s of [-1, 1]) trunk.sph(s * 0.34, 0, 1.36, 0.16, STEEL, "me").cyl(s * 0.38, 0.02, 0.86, 0.085, 0.075, 0.46, DULL, "me", 10).sph(s * 0.38, 0.1, 0.84, 0.095, STEEL, "me");
  trunk.cyl(0, 0, 0.82, 0.3, 0.2, 0.36, STEEL, "me", 18).sph(0, 0, 1.24, 0.31, STEEL, "me", 1, 0.82, 0.85, 18).cyl(0, 0, 0.78, 0.2, 0.29, 0.14, DULL, "me", 18).tor(0, 0, 1.53, 0.17, 0.035, DULL, Math.PI / 2, "me");
  helm.sph(0, 0, 0.22, 0.22, STEEL, "me", 0.95, 1, 1.12, 18).box(-0.15, 0.17, 0.2, 0.3, 0.06, 0.05, "#15131c", "m", 0);
  for (let k = 0; k < 6; k++) helm.sph(0, -0.02 - k * 0.07, 0.5 + Math.sin(k * 0.55) * 0.13, 0.085, k % 2 ? "#c22b3f" : "#a11f31", "m", 0.7, 1, 1, 8);
  for (const s of [-1, 1]) eyes.sph(s * 0.07, 0.235, 0.226, 0.028, "#ffe9a0", "on", 1, 0.4, 0.8, 8);
  const g = stand.group(),
    body = trunk.group(),
    head = helm.group(),
    look = eyes.group();
  head.position.y = NECK;
  look.visible = false;
  head.add(look);
  body.add(head, ...legs);
  body.position.y = 0.16;
  g.add(body);
  g.position.set(x, 0, y);
  g.userData = { t: "aller:armure:" + i, suit: { g, body, head, look, legs, x, y } };
  return g;
}
/** What one can do in front of it. */
export const armourAct = (x, y, i) => ({ x: x - 0.5, y: y + 0.55, t: "armure:" + i, n: "Entrer dans l'armure", rd: 1.5 });

// ───────── Inside ─────────

/** The helmet up, a leap, in; the helmet down, and a moment to find one's feet. */
const LEAP = 380,
  IN = 900,
  SHUT = 1040,
  READY = 1800;
let on = null;
export const suiting = () => !!on && on.phase != "worn";
export const inArmour = () => !!on;
const LINES = ["🛡️ Il fait sombre, là-dedans.", "🛡️ Ça sent le vieux fer.", "🛡️ Clang ?", "🛡️ Qui a laissé un sandwich ici ?"];
let told = 0;

export function touchArmour(i) {
  const { me, stage } = world;
  if (on) {
    if (on.phase == "worn") leave();
    return;
  }
  const s = stage.G.filter((g) => g.userData.suit)[i]?.userData.suit;
  if (!s) return;
  me.path = null;
  on = { s, phase: "in", t0: now(), last: 0, from: [me.x, me.y], size: me.g.userData.I.scale.clone(), step: 0 };
}
function leave() {
  const { me, stage } = world;
  me.path = null;
  // One lands in front of it.
  Object.assign(on, { phase: "out", t0: now(), last: 0, from: [me.x, Math.min((stage.h ?? 8) - 1.2, me.y + 1)], at: [me.x, me.y] });
}
/** As if nothing had happened: another scene, or once out of it. */
export function dropArmour() {
  if (!on) return;
  const { I } = world.me?.g?.userData ?? {};
  if (I) {
    I.visible = true;
    I.scale.copy(on.size);
  }
  const { body, head, look, legs, g } = on.s;
  g.add(body);
  body.position.set(0, 0.16, 0);
  body.rotation.set(0, 0, 0);
  head.position.y = NECK;
  head.rotation.set(0, 0, 0);
  for (const l of legs) l.rotation.x = 0;
  look.visible = false;
  on = null;
}
/** While it is on, there is that to do besides the rest. */
export function armourChoice(best) {
  if (!on) return best;
  if (on.phase != "worn") return null;
  const out = { t: "armure:out", n: "Sortir de l'armure" },
    rest = (best ? (best.all ?? [{ t: best.t, n: best.n }]) : []).filter((o) => !o.t.startsWith("armure:")),
    all = [out, ...rest];
  return { t: out.t, n: all.map((o) => o.n).join(), all };
}
const ease = (u) => ((v) => v * v * (3 - 2 * v))(clamp(u, 0, 1)),
  part = (t, a, b) => clamp((t - a) / (b - a), 0, 1),
  mix = (a, b, u) => a + (b - a) * u;
/** After everybody has moved. */
export function armourLife(t, dt, walking) {
  if (!on) return;
  const { me } = world,
    { s, size } = on,
    { I } = me.g.userData,
    { body, head, look, legs } = s,
    k = t - on.t0,
    due = (at) => k >= at && on.last < at && (on.last = at);
  // It goes where I go, from its plinth to anywhere; `far`: how far it is from home.
  const place = (x, y) => {
    const far = Math.hypot(x + 0.5 - s.x, y + 0.5 - s.y);
    body.position.set(x + 0.5 - s.x, 0.16 * (1 - part(far, 0.3, 0.7)), y + 0.5 - s.y);
  };
  const shaken = (from) => (still || k < from ? 0 : Math.sin((k - from) * 0.032) * 0.13 * Math.exp(-(k - from) / 240));
  if (on.phase == "worn") {
    place(me.x, me.y);
    I.visible = false;
    body.rotation.y = me.g.rotation.y;
    const swing = walking ? Math.sin(me.gait ?? 0) : 0;
    legs[0].rotation.x = swing * 0.6;
    legs[1].rotation.x = -swing * 0.6;
    body.rotation.z = still ? 0 : swing * 0.09;
    head.rotation.z = still ? 0 : -swing * 0.06 + (walking ? 0 : Math.sin(t * 0.0012) * 0.05);
    if (walking && Math.sign(swing) != on.step) {
      on.step = Math.sign(swing);
      playArmour("step");
    }
    look.visible = t % 3700 > 130;
    return;
  }
  const home = [s.x - 0.5, s.y - 0.5],
    out = on.phase == "out",
    [ax, ay] = out ? on.at : home,
    // The same leap, one way or the other.
    p = out ? 1 - part(k, 260, 780) : part(k, LEAP, IN),
    lid = out ? ease(part(k, 0, 200)) - ease(part(k, 820, 920)) : ease(part(k, 0, 300)) - ease(part(k, IN - 20, SHUT));
  me.x = mix(on.from[0], ax, p);
  me.y = mix(on.from[1], ay, p);
  if (!out) turnTo(me, k < LEAP ? Math.atan2(ax - on.from[0], ay - on.from[1]) : 0, dt * 1.5);
  head.position.y = NECK + lid * 0.95;
  head.rotation.x = -lid * 0.75;
  I.visible = p < 1;
  I.position.y = p * 0.95 + Math.sin(p * Math.PI) * 1.75;
  I.rotation.x = still ? 0 : (out ? -1 : 1) * Math.sin(p * Math.PI) * 0.35;
  // Knees bent before the leap; and thinner and thinner, to go through the collar.
  const crouch = out ? 0 : Math.sin(part(k, 120, LEAP) * Math.PI) * 0.22,
    slim = 1 - 0.6 * ease(part(p, 0.55, 1));
  I.scale.set(size.x * slim * (1 + crouch * 0.4), size.y * slim * (1 - crouch), size.z * slim * (1 + crouch * 0.4));
  if (!out) {
    if (due(60)) playArmour("lid");
    if (due(IN)) burst(t, s.x, s.y, 1.75, { n: 16, colors: ["#d8d2c4", "#b9b2a2"], from: 0.15, wide: 0.7, up: 0.7, fall: 1.2, life: 1.3, size: 0.2 });
    if (due(SHUT)) playArmour("clang");
    body.rotation.z = shaken(SHUT);
    body.rotation.x = shaken(SHUT + 60) * 0.5;
    look.visible = k > SHUT + 330 && !(k > SHUT + 480 && k < SHUT + 580);
    if (k > READY) {
      on.phase = "worn";
      say(me, LINES[told++ % LINES.length], 3200);
    }
    return;
  }
  place(...on.at);
  look.visible = false;
  body.rotation.z = shaken(260);
  if (due(20)) playArmour("lid");
  if (due(930)) {
    // Left to itself, it goes home as armours do: when nobody looks.
    playArmour("clang");
    burst(t, ax + 0.5, ay + 0.5, 1, { n: 26, colors: ["#d8d2c4", "#b9b2a2", "#fff3c0"], from: 0.35, wide: 0.9, up: 1.1, fall: 1.6, life: 1.2, size: 0.24 });
    dropArmour();
  }
}
