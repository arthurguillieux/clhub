import { lotOf, PLOT } from "./lots";

/**
 * The children's park, just north of the Agora: a great tree with its hut (up by the ladder, down along the wire), and games on
 * the ground. The children of the village who are old enough to go about alone come by themselves. In cells of its plot.
 */

/** The plot north of the Agora; were it taken, the next ones nobody lives on. */
const WISHES = [6, 7, 2, 12, 13];
export function playPlot(taken: number[]): number {
  const wish = WISHES.find((n) => !taken.includes(n));
  if (wish !== undefined) return wish;
  let n = 0;
  while (taken.includes(n)) n++;
  return n;
}
export const playAt = (plot: number) => lotOf(plot);

type Spot = readonly [number, number];
/** The great tree: its trunk, how high its floor is, that floor, the hut on it. */
export const TREE = { x: 3.7, y: 3.7, deck: 2.8, floor: { x0: 1.9, y0: 2.1, x1: 6.7, y1: 6.5 }, hut: { x0: 2.3, y0: 4.35, x1: 4.6, y1: 6.2 } } as const;
export const LADDER = { x: 5.7 } as const;
/** The wire: from above the floor to its post. */
export const WIRE = { from: [6.6, 4.2, 4.75], to: [13.4, 4.9, 2.1] } as const;
export const SWINGS = { x0: 8.8, x1: 13.2, y: 1.9, h: 2.35 } as const;
export const SLIDE = { x: 13.4, y: 8.1, up: 1.35 } as const;
export const SPIN = { x: 12.6, y: 13.2, r: 1.05 } as const;
export const SEESAW = { x: 10.2, y: 8.7, long: 1.55 } as const;
export const SAND = { x: 3.4, y: 12.7, r: 1.75 } as const;
export const SPRINGS: { x: number; y: number; k: 0 | 1 }[] = [
  { x: 9.6, y: 6.2, k: 0 },
  { x: 11.1, y: 6.5, k: 1 },
];
export const CAT_HOUSE = { x: 1.6, y: 8 } as const;
/** Her portrait, next to it; `a`: which way it looks. */
export const PORTRAIT = { x: 3.35, y: 7.75, a: 0.4 } as const;
/** Where the cat of the village curls up, before its door; on the ground of the village. */
export const denOf = (plot: number): [number, number] => [lotOf(plot).x + 2, lotOf(plot).y + 9];
export const PARENTS = [{ x: 6.2, y: 13.2, a: -Math.PI / 2 }, { x: 10.2, y: 12.2, a: Math.PI / 2 }] as const;
export const MARELLE: Spot[] = [[8.2, 14], [8.2, 13.35], [7.88, 12.7], [8.52, 12.7], [8.2, 12.05], [7.88, 11.4], [8.52, 11.4], [8.2, 10.75]];
/** The mushrooms: where, how wide. */
export const HOLE = [[5.6, 11.9, 0.3], [6.0, 11.2, 0.34], [5.6, 10.5, 0.3]] as const;
/** The openings of the fence: to the Agora, and to the street on the west. */
export const isGate = (side: "n" | "s" | "w" | "e", p: number) => (side === "s" && p >= 6 && p <= 9) || (side === "w" && p >= 8 && p <= 10);

// ───────── What one plays at ─────────

const EACH = (SWINGS.x1 - SWINGS.x0) / 3;
/** The middle of the swing number `i`, along its beam. */
export const swingAt = (i: number) => SWINGS.x0 + EACH * (i + 0.5);
export const SWING_LONG = SWINGS.h - 0.52;
/** Which way the seesaw lies: its red end is towards the north-west. */
const LIE = 0.5;
export const SEESAW_LIE = -LIE;
export const CHUTE = 2.35;
/** The chute of the slide: how far south and how high, from the top (0) to the ground (1). */
export const chuteAt = (u: number): [number, number] => [SLIDE.y + 0.66 + u * CHUTE, SLIDE.up - (SLIDE.up - 0.2) * (u < 0.86 ? (Math.sin((u / 0.86) * Math.PI - Math.PI / 2) + 1) / 2 : 1)];
/** The wire, from its beam (0) to its post (1): it sags a little. */
export const wireAt = (u: number): [number, number, number] => {
  const [a, b] = [WIRE.from, WIRE.to];
  return [a[0] + (b[0] + 0.45 - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - Math.sin(u * Math.PI) * 0.16];
};

/** Where one stands at a moment of a game: in cells of the plot, `z` above the ground; `a`, which way one looks; `tilt`, forwards. */
export interface Step {
  x: number;
  y: number;
  z: number;
  a: number;
  pose: "sit" | "climb" | "hang" | "look" | "walk" | "hands";
  tilt?: number;
}
export interface Game {
  /** Said on the button. */
  n: string;
  /** Where one comes to it, on foot. */
  at: Spot;
  /** Over by itself after that long, in ms, and where one is then. Without it, until one gets off. */
  lasts?: number;
  ends?: Spot;
  lines?: string[];
  /** At `t` ms from the start; `k`, how high a child or a grown-up sits: what to take off to be seated there. */
  step: (t: number, k: number) => Step;
}
const mix = (a: number, b: number, u: number) => a + (b - a) * Math.min(1, Math.max(0, u));
const swell = (t: number, over = 2600) => Math.min(1, t / over);
/** Where the swing hangs at a moment: an angle. */
export const swingOf = (t: number, i: number) => Math.sin(t * 0.0026) * swell(t, 4200) * (i === 2 ? 0.34 : 0.62);
export const tiltOf = (t: number) => Math.sin(t * 0.0021) * 0.2;
export const turnOf = (t: number) => t * 0.0015;
export const rockOf = (t: number) => Math.sin(t * 0.0062) * 0.3 * swell(t, 900);

const CLIMB = 1500;
/** Up the ladder, `u` from 0 to 1. */
const ladder = (u: number): Step => ({ x: LADDER.x, y: mix(TREE.floor.y1 + 0.95, TREE.floor.y1 + 0.24, u), z: u * TREE.deck, a: Math.PI, pose: "climb" });
/** On the floor of the hut, or inside its door. */
const PERCHES: Step[] = [
  { x: 5.5, y: 5.2, z: TREE.deck, a: 0.5, pose: "look" },
  { x: 5.3, y: 3, z: TREE.deck, a: 1.2, pose: "look" },
  { x: 6.2, y: 5.7, z: TREE.deck, a: 0.9, pose: "look" },
  { x: 4.75, y: 5.3, z: TREE.deck, a: 1.4, pose: "look" },
];
const up = (n: number): Game => {
  const p = PERCHES[n]!;
  return {
    n: "Monter à la cabane",
    at: [5, 7],
    lines: ["D'ici, on voit tout le village !", "Mot de passe ?", "C'est MA cabane.", "On dirait un bateau.", "Personne ne monte sans biscuit."],
    step: (t) => (t < CLIMB ? ladder(t / CLIMB) : { ...p, x: mix(LADDER.x, p.x, (t - CLIMB) / 700), y: mix(TREE.floor.y1 - 0.3, p.y, (t - CLIMB) / 700), pose: t < CLIMB + 700 ? "walk" : p.pose }),
  };
};
const GLIDE = 2700;
/** How far down the wire after `t` ms: slow at first, held back at the end. */
export const glideOf = (t: number) => {
  const u = Math.min(1, Math.max(0, t / GLIDE));
  return 0.96 * u * u * (2.6 - 1.6 * u);
};
const HANG = 1.86;
/** Along the wire, hanging from its handle. */
const glide = (t: number, k: number): Step => {
  const [x, y, z] = wireAt(glideOf(t));
  return { x, y, z: Math.max(0.2, z - HANG * (0.72 + k * 0.67)), a: Math.PI / 2, pose: "hang", tilt: -0.22 * Math.sin(Math.min(1, t / GLIDE) * Math.PI) };
};
const DOOR: Spot = [6.1, 4.2];
export const WIRE_FROM = CLIMB + 800;
export const GAMES: Record<string, Game> = {
  ...Object.fromEntries(
    [0, 1, 2].map((i) => [
      "swing" + i,
      {
        n: "Me balancer",
        at: [Math.floor(swingAt(i)), 3] as Spot,
        lines: ["Plus haut !", "Wouhou !", "Je touche les nuages !", "Pousse-moi !"],
        step: (t: number, k: number): Step => {
          const w = swingOf(t, i);
          return { x: swingAt(i), y: SWINGS.y + Math.sin(w) * (SWING_LONG + k), z: SWINGS.h - 0.1 - Math.cos(w) * (SWING_LONG + k), a: 0, pose: "sit", tilt: -w };
        },
      },
    ]),
  ),
  ...Object.fromEntries(
    [-1, 1].map((s, i) => [
      "seesaw" + i,
      {
        n: "Monter sur la bascule",
        at: (s < 0 ? [8, 7] : [11, 9]) as Spot,
        lines: ["À toi !", "Boing !", "Ne descends pas d'un coup, hein ?", "Plus on est lourd, plus on rit."],
        step: (t: number, k: number): Step => {
          const l = (SEESAW.long - 0.24) * s;
          return { x: SEESAW.x + Math.cos(LIE) * l, y: SEESAW.y + Math.sin(LIE) * l, z: 0.62 + Math.sin(tiltOf(t)) * l - k, a: Math.atan2(-Math.cos(LIE) * s, -Math.sin(LIE) * s), pose: "sit" };
        },
      },
    ]),
  ),
  ...Object.fromEntries(
    [0, 1, 2, 3].map((i) => [
      "spin" + i,
      {
        n: "Tourner sur le tourniquet",
        at: ([[12, 11], [11, 14], [10, 13], [14, 14]] as Spot[])[i]!,
        lines: ["Ça tourne !", "Plus vite !", "J'ai la tête à l'envers.", "Je crois que je vais voir double."],
        step: (t: number, k: number): Step => {
          const w = turnOf(t) + (i * Math.PI) / 2 + Math.PI / 4 - 0.39;
          return { x: SPIN.x + Math.cos(w) * 0.58, y: SPIN.y - Math.sin(w) * 0.58, z: 0.24 - k * 0.9, a: w + Math.PI / 2, pose: "sit" };
        },
      },
    ]),
  ),
  ...Object.fromEntries(
    SPRINGS.map((s, i) => [
      "spring" + i,
      {
        n: i ? "Monter sur l'escargot" : "Monter sur le canard",
        at: [Math.floor(s.x), 7] as Spot,
        lines: i ? ["Hue, l'escargot !", "Il n'est pas si lent !"] : ["Coin coin !", "Au galop, canard !"],
        step: (t: number, k: number): Step => {
          const w = rockOf(t),
            a = SPRING_WAY[i]!;
          return { x: s.x + Math.sin(a) * Math.sin(w) * 0.5, y: s.y + Math.cos(a) * Math.sin(w) * 0.5, z: 0.36 + 0.52 * Math.cos(w) - k, a, pose: "sit", tilt: w };
        },
      },
    ]),
  ),
  slide: {
    n: "Faire du toboggan",
    at: [13, 5],
    lasts: 3300,
    ends: [13, 11],
    lines: ["Attention, j'arrive !", "Encore !", "Youhouuu !"],
    step: (t, k) => {
      if (t < 1300) return { x: SLIDE.x, y: mix(SLIDE.y - 1.9, SLIDE.y - 0.5, t / 1300), z: mix(0, SLIDE.up, t / 1300), a: 0, pose: "walk" };
      if (t < 1700) return { x: SLIDE.x, y: mix(SLIDE.y - 0.5, SLIDE.y + 0.6, (t - 1300) / 400), z: SLIDE.up, a: 0, pose: "walk" };
      const u = Math.min(1, (t - 1700) / 1400),
        [y, z] = chuteAt(u * u * (1.7 - 0.7 * u));
      return { x: SLIDE.x, y, z: z + 0.04 - k * 0.92, a: 0, pose: "sit", tilt: -0.3 * Math.sin(u * Math.PI) };
    },
  },
  wire: {
    n: "Prendre la tyrolienne",
    at: [5, 7],
    lasts: WIRE_FROM + GLIDE + 250,
    ends: [12, 5],
    lines: ["À MOI LA LIBERTÉ !", "Aaaaaah !", "Chaud devant !", "Même pas peur !"],
    step: (t, k) => (t < CLIMB ? ladder(t / CLIMB) : t < WIRE_FROM ? { x: mix(LADDER.x, DOOR[0], (t - CLIMB) / 700), y: mix(TREE.floor.y1 - 0.3, DOOR[1], (t - CLIMB) / 700), z: TREE.deck, a: 2.8, pose: "walk" } : glide(t - WIRE_FROM, k)),
  },
  // From up there already: straight along the wire, or back down the ladder.
  jump: { n: "Descendre en tyrolienne", at: [5, 7], lasts: 700 + GLIDE + 250, ends: [12, 5], lines: ["À MOI LA LIBERTÉ !", "Aaaaaah !", "Chaud devant !"], step: (t, k) => (t < 700 ? { x: mix(5.5, DOOR[0], t / 600), y: mix(4.9, DOOR[1], t / 600), z: TREE.deck, a: 2.4, pose: "walk" } : glide(t - 700, k)) },
  down: { n: "Redescendre par l'échelle", at: [5, 7], lasts: CLIMB + 500, ends: [5, 7], step: (t) => (t < 500 ? { x: mix(5.5, LADDER.x, t / 500), y: mix(5, TREE.floor.y1 - 0.2, t / 500), z: TREE.deck, a: 0, pose: "walk" } : ladder(1 - (t - 500) / CLIMB)) },
  hop: {
    n: "Jouer à la marelle",
    at: [8, 14],
    lasts: 600 * 9,
    ends: [8, 9],
    lines: ["Un, deux, trois… ciel !", "Sans toucher les lignes !", "Terre… ciel !"],
    step: (t) => {
      const i = Math.min(8, Math.floor(t / 600)),
        u = Math.min(1, (t - i * 600) / 430),
        at = (n: number): Spot => (n <= 0 ? [8.2, 14.75] : n > MARELLE.length ? [8.3, 9.8] : MARELLE[n - 1]!),
        [p, q] = [at(i), at(i + 1)];
      return { x: mix(p[0], q[0], u), y: mix(p[1], q[1], u), z: Math.sin(Math.min(1, u) * Math.PI) * 0.34, a: Math.PI, pose: "look" };
    },
  },
  ...Object.fromEntries(
    [0, 1, 2].map((i) => {
      const w = [0.5, 1.7, 2.9][i]!;
      return [
        "sand" + i,
        {
          n: "Jouer dans le sable",
          at: ([[5, 12], [4, 14], [1, 13]] as Spot[])[i]!,
          lines: ["Je fais un château.", "C'est une fusée. Ça se voit, non ?", "J'ai trouvé un trésor ! Ah non, un caillou.", "Qui a pris la pelle ?"],
          step: (_t: number, k: number): Step => ({ x: SAND.x + Math.cos(w) * 0.95, y: SAND.y + Math.sin(w) * 0.95, z: 0.19 - k * 0.92, a: Math.atan2(-Math.cos(w), -Math.sin(w)), pose: "sit" }),
        },
      ];
    }),
  ),
  ...Object.fromEntries([0, 1, 2, 3].map((n) => ["tree" + n, up(n)])),
};
/** Which way each animal looks. */
export const SPRING_WAY = [0.9, 0.5];
/** Up on the floor of the hut, whatever the place. */
export const isUpThere = (g: string | null | undefined) => !!g?.startsWith("tree");
/** The places of a game, « swing » or « tree » without its number: the first free one is taken. */
export const placesOf = (k: string) => Object.keys(GAMES).filter((g) => g === k || g.replace(/\d$/, "") === k);
/** What a child goes and plays at by themselves. */
export const BY_THEMSELVES = Object.keys(GAMES).filter((g) => g !== "jump" && g !== "down");

/** How high one steps to get over its fence, that stops nobody: it is only knee-high. In cells of its plot. */
export const overFence = (x: number, y: number): number => {
  const lines: ["n" | "s" | "w" | "e", number, number][] = [["n", y - 0.28, x], ["s", y - PLOT + 0.28, x], ["w", x - 0.28, y], ["e", x - PLOT + 0.28, y]];
  return Math.max(0, ...lines.map(([side, far, along]) => (along < 0 || along >= PLOT || isGate(side, Math.floor(along)) ? 0 : 0.5 * Math.max(0, 1 - (far / 0.7) ** 2))));
};
/** The cells nobody walks through, on its own plot: under the hut one would be out of sight. */
export function playCells(): Spot[] {
  const out: Spot[] = [];
  const near = (x: number, y: number, at: { x: number; y: number }, r: number) => Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) < r;
  for (let x = 0; x < PLOT; x++)
    for (let y = 0; y < PLOT; y++) {
      if (
        (x <= 6 && y <= 5) ||
        (x >= 9 && x <= 12 && y >= 1 && y <= 2) ||
        (x >= 12 && x <= 14 && y >= 6 && y <= 10) ||
        near(x, y, SAND, 1.9) ||
        near(x, y, SPIN, 1.2) ||
        near(x, y, SEESAW, 0.95) ||
        SPRINGS.some((s) => near(x, y, s, 0.6)) ||
        near(x, y, CAT_HOUSE, 0.95) ||
        near(x, y, PORTRAIT, 0.6) ||
        PARENTS.some((p) => near(x, y, p, 0.8)) ||
        (x === 13 && y === 4)
      )
        out.push([x, y]);
    }
  return out;
}
export const playBlocks = (plot: number): string[] => {
  const o = playAt(plot);
  return playCells().map(([x, y]) => `${o.x + x},${o.y + y}`);
};
