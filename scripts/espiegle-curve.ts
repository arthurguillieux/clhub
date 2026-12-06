/**
 * Plays Un service à l'Espiègle by itself in several ways, to judge its difficulty after a change of numbers:
 *   npx tsx scripts/espiegle-curve.ts
 * The service never ends by itself, so what we look at is how far each gets and how long it takes. What we want: one
 * kind of tower, or towers and nothing else, stops early; varied, upgraded and with the two powers well timed goes
 * clearly further; and nobody holds for ever (a game stays short).
 */
import { CELL, H, PATH_CELLS, PATH_LENGTH, TREAT_RANGE, advance, build, costOf, newDefense, pointAt, offerTreat, shoutHot, scoreOf, upgrade, upgradeCost, type TowerKind } from "../src/modules/arcade/domain/defense";

const spots: [number, number][] = [];
for (const r of [4, 6, 2, 8, 10]) for (const c of [4, 3, 5, 2, 6]) if (!PATH_CELLS.has(`${c},${r}`) && r * CELL < H) spots.push([c, r]);

function playAlone(mix: TowerKind[], opts: { upgradeAfter?: number; powers?: boolean }) {
  const s = newDefense();
  let i = 0;
  for (let tick = 0; tick < 30 * 3600 && s.status === "playing"; tick++) {
    const kind = mix[i % mix.length]!;
    const next = opts.upgradeAfter !== undefined && i >= opts.upgradeAfter ? s.towers.filter((t) => t.level < 3).sort((a, b) => upgradeCost(a.kind, a.level) - upgradeCost(b.kind, b.level))[0] : undefined;
    if (next) upgrade(s, next);
    else if (i < spots.length && s.money >= costOf(s, kind) && build(s, kind, ...spots[i]!)) i++;
    if (opts.powers) {
      const front = [...s.guests].sort((a, b) => b.dist - a.dist)[0];
      if (front && front.dist > PATH_LENGTH * 0.6) {
        const p = pointAt(front.dist - 25);
        const hit = s.guests.filter((g) => Math.hypot(pointAt(g.dist).x - p.x, pointAt(g.dist).y - p.y) < TREAT_RANGE).length;
        if (hit >= 2) offerTreat(s, p.x, p.y);
        if (front.dist > PATH_LENGTH * 0.75 && s.guests.length > 4) shoutHot(s);
      }
    }
    advance(s, 1 / 30);
  }
  return s;
}

const mixes: [string, TowerKind[]][] = [
  ["bons mots", ["joke"]],
  ["plats seuls", ["dish"]],
  ["mots + plats", ["joke", "dish"]],
  ["les trois", ["joke", "dish", "joke", "drink", "dish"]],
];
for (const [name, mix] of mixes)
  for (const [how, opts] of [["pose seule", {}], ["6 tours puis améliorations", { upgradeAfter: 6 }], ["+ pouvoirs", { upgradeAfter: 6, powers: true }]] as const) {
    const s = playAlone(mix, opts);
    console.log(`${name.padEnd(14)} ${how.padEnd(28)} ${s.status === "playing" ? "SANS FIN" : ""} tablées servies ${String(s.served).padStart(2)}  ${s.towers.length} tours  ${s.money} pièces  ${Math.round(s.t)} s  ${scoreOf(s)} pts`);
  }

/** The same, by 200 players who choose their squares, towers and moments at random: how forgiving the game is. */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function playAtRandom(powers: boolean, upgrades: boolean) {
  const s = newDefense();
  const where = spots.filter(([, r]) => r < 10).map((p) => ({ p, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.p);
  const water = 0.35 + rnd() * 0.35;
  const drink = 0.05 + rnd() * 0.25;
  const upgradeAfter = upgrades ? 3 + Math.floor(rnd() * 8) : Infinity;
  const bellAt = 0.35 + rnd() * 0.4;
  let kind: TowerKind = "joke";
  let i = 0;
  for (let tick = 0; tick < 30 * 3600 && s.status === "playing"; tick++) {
    const next = i >= upgradeAfter ? s.towers.filter((t) => t.level < 3).sort((a, b) => upgradeCost(a.kind, a.level) - upgradeCost(b.kind, b.level))[0] : undefined;
    if (next) upgrade(s, next);
    else if (i < where.length && build(s, kind, ...where[i]!)) {
      i++;
      const x = rnd();
      kind = x < water ? "joke" : x < water + drink ? "drink" : "dish";
    }
    if (powers && (s.wait.treat <= 0 || s.wait.hot <= 0)) {
      const at = s.guests.map((g) => pointAt(g.dist));
      const crowd = at.map((p) => ({ p, n: at.filter((o) => Math.hypot(o.x - p.x, o.y - p.y) < TREAT_RANGE).length })).sort((a, b) => b.n - a.n)[0];
      const front = s.guests.reduce((m, g) => Math.max(m, g.dist), 0);
      if (crowd && (crowd.n >= 4 || front > PATH_LENGTH * 0.85)) offerTreat(s, crowd.p.x, crowd.p.y);
      if (front > PATH_LENGTH * bellAt && at.length > 5) shoutHot(s);
    }
    advance(s, 1 / 30);
  }
  return s;
}
console.log("— 200 parties au hasard —");
for (const [name, powers, upgrades] of [["pose seule", false, false], ["+ améliorations", false, true], ["+ pouvoirs", true, false], ["tout", true, true]] as const) {
  const games = Array.from({ length: 200 }, () => playAtRandom(powers, upgrades));
  const at = (xs: number[], k: number) => xs.sort((a, b) => a - b)[Math.floor(k * (xs.length - 1))]!;
  const served = games.map((s) => s.served);
  const time = games.map((s) => s.t / 60);
  console.log(`${name.padEnd(16)} tablées servies : ${[0.1, 0.5, 0.9, 1].map((k) => at(served, k)).join(" / ")}  minutes : ${[0.5, 1].map((k) => at(time, k).toFixed(1)).join(" / ")}  points : ${at(games.map(scoreOf), 0.5)} / ${at(games.map(scoreOf), 1)}  (10 %, médiane, 90 %, meilleur)`);
}
