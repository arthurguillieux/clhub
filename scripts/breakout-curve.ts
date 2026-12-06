/**
 * Reads the casse-briques difficulty curve without anyone playing: three virtual players (a beginner, a regular, an
 * expert) play many games on the real engine, and the table says how long a game lasts, how far it goes, and where
 * players fall. Change the numbers in TUNING (src/modules/arcade/domain/breakout.ts), run it again:
 *
 *   npx tsx scripts/breakout-curve.ts
 *
 * The virtual players are only a yardstick (they follow the ball, they don't think); the real games the club plays
 * (duration and level reached, kept with each score) are the truth — see the admin page « La courbe du casse-briques ».
 */
import { advance, launch, movePaddle, newGame, paddleWidth, PADDLE_Y, TUNING, type BreakoutState } from "../src/modules/arcade/domain/breakout";

const mulberry = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Skill {
  name: string;
  /** Paddle speed, px/s (a thumb, a mouse). */
  speed: number;
  /** How far off the ball's line the paddle's aim is, px, redrawn every `think` seconds. */
  error: number;
  think: number;
  /** Goes for the capsules that fall near. */
  catches: boolean;
}
const SKILLS: Skill[] = [
  { name: "débutant", speed: 260, error: 26, think: 0.3, catches: false },
  { name: "habitué", speed: 420, error: 14, think: 0.18, catches: true },
  { name: "expert", speed: 700, error: 6, think: 0.08, catches: true },
];

const DT = 1 / 60;
const LIMIT = 15 * 60; // seconds of play: a game still going after this is « endless »

function play(skill: Skill, seed: number) {
  const rand = mulberry(seed);
  let s: BreakoutState = newGame();
  let aim = 0;
  let nextThink = 0;
  const levelStart: number[] = [0];
  let t = 0;
  while (s.status === "playing" && t < LIMIT) {
    t += DT;
    if (s.stuck) s = launch(s, rand);
    // What to stand under: a capsule worth catching, else the lowest ball coming down.
    const falling = s.balls.filter((b) => b.vy > 0).sort((a, b) => b.y - a.y)[0];
    const drop = skill.catches ? s.drops.filter((d) => d.y > PADDLE_Y - 150).sort((a, b) => b.y - a.y)[0] : undefined;
    if (t >= nextThink) {
      aim = (rand() - 0.5) * 2 * skill.error + (rand() - 0.5) * paddleWidth(s) * 0.6;
      nextThink = t + skill.think;
    }
    const target = drop && !falling ? drop.x : falling ? falling.x + aim : s.paddleX;
    const step = Math.min(skill.speed * DT, Math.abs(target - s.paddleX));
    s = movePaddle(s, s.paddleX + Math.sign(target - s.paddleX) * step);
    const before = s.level;
    s = advance(s, DT, rand);
    if (s.level !== before) levelStart[s.level - 1] = t;
  }
  return { seconds: s.seconds, level: s.level, score: s.score, endless: s.status === "playing", levelStart };
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

const N = 60;
console.log(`Casse-briques — courbe simulée (${N} parties par joueur virtuel). Réglages : briques ${TUNING.rowsStart} rangées au départ, vitesse ${TUNING.speedStart} +${TUNING.speedPerLevel}/niveau, raquette ${TUNING.paddleStart} −${TUNING.paddlePerLevel}/niveau, capsule ${Math.round(TUNING.dropChance * 100)} %.\n`);
for (const skill of SKILLS) {
  const games = Array.from({ length: N }, (_, i) => play(skill, 1000 + i));
  console.log(`■ ${skill.name} — durée médiane ${fmt(median(games.map((g) => g.seconds)))}, niveau médian atteint ${median(games.map((g) => g.level))}, score médian ${median(games.map((g) => g.score))}${games.some((g) => g.endless) ? `, ${games.filter((g) => g.endless).length} parties sans fin (> ${LIMIT / 60} min)` : ""}`);
  const maxLevel = Math.max(...games.map((g) => g.level));
  const rows: string[] = [];
  for (let l = 1; l <= Math.min(maxLevel, 12); l++) {
    const reached = games.filter((g) => g.level >= l);
    const durations = reached.filter((g) => g.levelStart[l] !== undefined).map((g) => g.levelStart[l]! - (g.levelStart[l - 1] ?? 0));
    rows.push(`   niveau ${String(l).padStart(2)} : atteint par ${String(Math.round((reached.length / N) * 100)).padStart(3)} % · ${durations.length ? `${fmt(median(durations))} pour le finir` : "jamais fini"}`);
  }
  console.log(rows.join("\n"), "\n");
}
