import * as T from "three";
import { JOKES, readingMs } from "../domain/jokes";
import { Batch, shade, still } from "./bricks";
import { burst } from "./dust";
import { bough } from "./nature";
import { playTree } from "./sound";
import { shout } from "./wildlife";

/** Behind the sword, the oldest tree of the Lost Woods. It has a face, a beard of lichen, and it only knows Toto's jokes. */

export const TREE = "souche";
export const TREE_NAME = "Grand-Souche";
/** Its foot, in the corner of the clearing the sword leaves in the shade; and how far its roots spread. */
export const FOOT = [3.7, 3.7];
export const ROOTS = 3.1;
const BARK = "#6b5243",
  MOSS = "#6fa257",
  LEAF = ["#3c7d4a", "#4c9155", "#2f6b45", "#5ea25a"];
const { sin, cos, PI } = Math;

/** It is drawn facing the south, then turned towards whoever comes. */
export function oldTree() {
  const g = new T.Group(),
    b = new Batch(),
    crown = new Batch(),
    jaw = new Batch(),
    lids = new Batch(),
    brows = new Batch(),
    dark = shade(BARK, 0.72);
  // The trunk, wide at its foot, and the folds of its bark.
  bough(b, [[0, -0.2, -0.2], [0, -0.1, 1.6], [-0.1, -0.15, 3.4], [0.1, -0.3, 5]], 1.95, 1.3, BARK, 15);
  for (let i = 0; i < 11; i++) {
    const a = 0.3 + (i / 11) * PI * 2,
      r = 1.5;
    if (sin(a) > 0.72) continue;
    bough(b, [[cos(a) * r * 1.15, sin(a) * r * 1.15 - 0.2, 0], [cos(a + 0.12) * r * 0.98, sin(a + 0.12) * r * 0.98 - 0.15, 2], [cos(a) * r * 0.8, sin(a) * r * 0.8 - 0.25, 4.4]], 0.34, 0.16, shade(BARK, 0.84 + (i % 3) * 0.12));
  }
  // Its roots, over the ground and into it.
  for (let i = 0; i < 9; i++) {
    const a = 0.2 + (i / 9) * PI * 2,
      l = 2.5 + (i % 3) * 0.32,
      at = (d, z, w = 0) => [cos(a + w) * d, sin(a + w) * d - 0.1, z];
    bough(b, [at(1.2, 0.85), at(1.9, 0.38, 0.08), at(l, 0.12, 0.2), at(l + 0.5, -0.15, 0.3)], 0.46, 0.13, shade(BARK, 0.88 + (i % 2) * 0.16));
    b.sph(...at(1.75, 0.68, 0.06), 0.34, MOSS, "m", 1.2, 1.2, 0.42, 10);
  }
  // The face. Two hollows, and in each of them something bright.
  for (const s of [-1, 1]) {
    b.sph(s * 0.62, 1.2, 2.86, 0.44, "#2a1b17", "m", 1.05, 0.62, 0.92, 18);
    b.sph(s * 0.6, 1.36, 2.84, 0.31, "#ffe3a0", "on", 1, 0.62, 1, 18).sph(s * 0.56, 1.53, 2.82, 0.13, "#2a1712", "gl", 1, 0.5, 1.15, 12).sph(s * 0.56 + 0.05, 1.585, 2.88, 0.04, "#ffffff", "on", 1, 0.5, 1, 8);
    bough(b, [[s * 0.2, 1.42, 2.52], [s * 0.62, 1.56, 2.4], [s * 1.06, 1.28, 2.62]], 0.13, 0.09, shade(BARK, 1.12));
    b.sph(s * 0.98, 1.14, 2.04, 0.36, shade(BARK, 1.1), "m", 1, 0.8, 0.85, 12);
    // The lids turn round the eyes.
    lids.cap(s * 0.6, 0, 0, 0.4, shade(BARK, 1.12), 0.5, 0, "m");
    bough(brows, [[s * 0.16, 1.5, 3.46], [s * 0.6, 1.62, 3.5], [s * 1.16, 1.22, 3.2]], 0.17, 0.1, MOSS, 8);
    for (let i = 0; i < 5; i++) brows.sph(s * (0.24 + i * 0.2), 1.6 - i * i * 0.022, 3.53 - i * i * 0.017, 0.16, shade(MOSS, 0.86 + (i % 3) * 0.14), "m", 1, 0.8, 0.8, 8);
  }
  // Its nose is a branch that broke; one leaf still holds on.
  bough(b, [[0, 1.1, 2.9], [0.04, 1.66, 2.5], [0.02, 2.02, 2.24]], 0.27, 0.23, shade(BARK, 1.16), 10);
  b.sph(0.02, 2.06, 2.22, 0.24, "#c9a173", "m", 1, 0.5, 1, 12).sph(0.02, 2.16, 2.22, 0.12, "#a87c52", "m", 1, 0.3, 1, 10);
  b.cyl(0.24, 1.72, 2.56, 0.02, 0.03, 0.3, dark, "m", 5).sph(0.32, 1.74, 2.92, 0.14, "#8fd06a", "m", 1.1, 0.35, 0.8, 8);
  // The mouth: a hollow, its upper lip, and the lower one that moves with the beard.
  b.sph(0, 1.22, 1.4, 0.7, "#1d100e", "m", 1.08, 0.58, 0.88, 20).sph(0, 1.42, 1.1, 0.3, "#b5564e", "m", 1.1, 0.5, 0.5, 14);
  bough(b, [[-0.92, 1.24, 1.66], [-0.45, 1.58, 1.9], [0, 1.68, 1.84], [0.45, 1.58, 1.9], [0.92, 1.24, 1.66]], 0.14, 0.14, shade(BARK, 1.12), 8);
  bough(jaw, [[-0.86, 1.2, 0.2], [-0.42, 1.54, -0.02], [0, 1.64, -0.08], [0.42, 1.54, -0.02], [0.86, 1.2, 0.2]], 0.16, 0.16, shade(BARK, 1.08), 8);
  jaw.box(-0.36, 1.42, 0.06, 0.2, 0.12, 0.17, "#efe2c4", "m", 0.03);
  for (let i = -6; i <= 6; i++)
    for (const back of [1, 0]) {
      const x = (i + back * 0.5) * 0.135,
        y = 1.58 - x * x * 0.42 - back * 0.1,
        l = 1.12 - Math.abs(i) * 0.105 + (i % 2) * 0.1 + back * 0.12;
      bough(jaw, [[x, y, -0.02], [x * 1.06, y + 0.15, -l * 0.45], [x * 0.82, y + 0.12, -l]], 0.15, 0.035, shade("#86ad72", (back ? 0.72 : 0.92) + ((i + 6) % 3) * 0.09), 6);
    }
  // Its arms, up into the leaves.
  for (const [a, l, z] of [[0.35, 2.7, 6.1], [2.7, 2.8, 5.9], [1.5, 1.6, 6.9], [4.2, 2.4, 6.6], [5.4, 2.5, 6.4]])
    bough(b, [[cos(a) * 0.7, sin(a) * 0.5 - 0.2, 4.2], [cos(a) * l * 0.6, sin(a) * l * 0.5, 5.1], [cos(a) * l, sin(a) * l * 0.7, z]], 0.5, 0.2, shade(BARK, 0.95), 8);
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4,
      r = 0.4 + Math.sqrt(i / 30) * 3,
      z = 1.9 - r * 0.42 + (i % 3) * 0.42;
    crown.sph(cos(a) * r, sin(a) * r * 0.82 - 0.3, z, 1.02 + (i % 4) * 0.12, shade(LEAF[i % 4], 0.84 + z * 0.13), "m", 1.1, 1.1, 0.78, 11);
  }
  // Long mosses hang from it, and small lights.
  for (let i = 0; i < 13; i++) {
    const a = 0.1 + i * 0.5,
      r = 2.9 + (i % 3) * 0.28,
      [x, y, l] = [cos(a) * r, sin(a) * r * 0.82 - 0.3, 0.55 + (i % 4) * 0.22];
    if (Math.abs(x) < 1.4 && y > 0) continue;
    crown.cyl(x, y, 0.35 - l, 0.012, 0.03, l, "#7fae6a", "m", 5);
    if (i % 2) crown.sph(x, y, 0.3 - l, 0.075, "#ffe08a", "on", 1, 1, 1, 8);
  }
  // Mushrooms on its flank, like steps.
  for (const [a, z, k] of [[0.2, 1.1, 1], [0.05, 1.55, 0.8], [0.25, 1.95, 0.65], [2.95, 0.95, 0.9], [3.1, 1.35, 0.7]]) b.cap(cos(a) * 1.72, sin(a) * 1.72 - 0.1, z, 0.34 * k, "#ffb060", 0.45, 0, "m").sph(cos(a) * 1.72, sin(a) * 1.72 - 0.1, z, 0.3 * k, "#ffe6bd", "m", 1, 1, 0.16, 10);
  const parts = Object.fromEntries(Object.entries({ crown, jaw, lids, brows }).map(([k, v]) => [k, v.group()]));
  parts.crown.position.y = 5.6;
  parts.jaw.position.y = 1.2;
  parts.lids.position.set(0, 2.84, 1.22);
  g.add(b.group(), ...Object.values(parts));
  g.position.set(FOOT[0], 0, FOOT[1]);
  g.rotation.y = PI / 4;
  g.userData = { t: "aller:" + TREE, parts, talk: 0, laugh: 0, step: null, next: 0 };
  return g;
}

/** The jokes still to be told, in no order; all of them before any comes back. */
let pack = [];
let joke = null;
const over = (text, ms) => shout({ x: FOOT[0] + 1, y: FOOT[1] + 1, up: 3.1 }, text, ms);
/** One listens to it: the next joke; or, for whoever can't wait, how this one ends. */
export function listen(tree) {
  const u = tree.userData,
    t = performance.now();
  if (u.step == "start") return void (u.next = t);
  if (!pack.length) {
    pack = [...JOKES];
    for (let i = pack.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pack[i], pack[j]] = [pack[j], pack[i]];
    }
    // Never the same one twice running.
    if (pack.at(-1) == joke) pack.reverse();
  }
  joke = pack.pop();
  tell(u, t, "start", joke.start);
}
function tell(u, t, step, text) {
  const ms = readingMs(text);
  u.step = step;
  u.next = t + ms;
  u.talk = t + ms * 0.62;
  over(text, ms + 200);
  playTree("parle", (ms * 0.62) / 1000);
}
/** Every moment: it breathes, blinks, speaks; and laughs at its own jokes. */
export function treeLife(tree, t) {
  const u = tree.userData,
    { crown, jaw, lids, brows } = u.parts;
  if (u.step && t >= u.next) {
    if (u.step == "start") tell(u, t, "end", joke.end);
    else if (u.step == "end") {
      u.step = "laugh";
      u.next = t + 2300;
      u.laugh = t + 2100;
      over("Ho ! Ho ! Ho !", 2100);
      playTree("rit");
      burst(t, FOOT[0] + 0.6, FOOT[1] + 0.6, 5, { n: 26, colors: ["#a6dc7c", "#7cc862", "#d8e88a"], from: 2.6, wide: 0.8, up: 0.2, fall: 1.1, life: 2.8, size: 0.36 });
    } else u.step = null;
  }
  const speaks = t < u.talk,
    laughs = t < u.laugh,
    open = laughs ? 0.62 + 0.3 * sin(t * 0.022) : speaks ? 0.2 + 0.3 * Math.abs(sin(t * 0.0125) * sin(t * 0.0047 + 1)) : 0.06;
  jaw.position.y += (1.26 - open * 0.62 - jaw.position.y) * 0.35;
  // Half asleep, unless it tells something. When it laughs, its eyes close.
  const blink = !still && t % 4700 < 150;
  lids.rotation.x += ((laughs || blink ? 1.5 : u.step ? -0.12 : 0.42) - lids.rotation.x) * 0.3;
  brows.position.y += ((laughs ? 0.13 : speaks ? 0.08 + 0.05 * sin(t * 0.006) : 0) - brows.position.y) * 0.15;
  if (still) return;
  crown.rotation.z = sin(t * 0.0007) * 0.012 + (laughs ? sin(t * 0.03) * 0.022 : 0);
  crown.position.y = 5.6 + (laughs ? Math.abs(sin(t * 0.015)) * 0.09 : 0);
}
/** The square `[x, y]`, is it among its roots? */
export const amongRoots = (x, y, more = 0) => Math.hypot(x + 0.5 - FOOT[0], y + 0.5 - FOOT[1]) < ROOTS + more;
