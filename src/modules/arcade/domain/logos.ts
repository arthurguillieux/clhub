import type { ArcadeGameId } from "./games";

/**
 * The little pictogram of each game, on a square of 48: drawn in neon on the arcade's cartridges (GameIcon), cast in
 * gold, silver or bronze for the trophies of the village.
 */
export interface LogoShape {
  /** An SVG path; one that ends in « z » has an inside. */
  d: string;
  /** Width of its line, 3 unless said; 0: no line. */
  w?: number;
  /** Its inside is painted. */
  fill?: true;
  /** Not in the colour of the game. */
  color?: string;
  opacity?: number;
}
export interface Logo {
  shapes: LogoShape[];
  /** Written in the middle. */
  text?: string;
}

const oval = (x: number, y: number, a: number, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const dot = (x: number, y: number, a: number, b?: number, color?: string): LogoShape => ({ d: oval(x, y, a, b), w: 0, fill: true, color });
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const BEAK = "#ff7a29";
const EYE = "#05050b";

export const LOGOS: Record<ArcadeGameId, Logo> = {
  "beat-your-dindon": {
    shapes: [{ d: "M14 8h20a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" }, { d: "M15 17h18M15 37h18M6 14v8M42 14v8M6 32v8M42 32v8" }, dot(24, 27, 5)],
  },
  antenne: { shapes: [{ d: box(7, 14, 34, 26, 5) }, { d: "M16 6l8 8 8-8" }, { d: "M20 21l11 6-11 6z" }] },
  hopital: { shapes: [{ d: box(7, 9, 34, 32, 6) }, { d: "M10 26h8l3-8 6 15 3-7h8" }] },
  shoot: { shapes: [{ d: "M7 15h9l3-5h10l3 5h9v24H7z" }, { d: oval(24, 26, 7.5) }, dot(36, 20, 1.8)] },
  serpent: {
    shapes: [{ d: "M14 8h13v20c2 4 6 5 11 6 4 1 4 4 3 7H27c-3-3-5-3-7 0h-7c2-12 2-22 1-33z" }, { d: "M8 22c8-5 12 6 20 1s10-7 14-6" }, dot(42, 17, 2.6)],
  },
  demineur: {
    shapes: [{ d: "M12 38c0-18 5-26 12-26s12 8 12 26" }, { d: "M5 40h38" }, { d: oval(19, 23, 4), w: 2.2 }, { d: oval(29, 23, 4), w: 2.2 }, dot(24, 31, 4, 2.8)],
  },
  "casse-briques": {
    shapes: [{ d: "M5 8h12v7H5zM18 8h12v7H18zM31 8h12v7H31zM11 17h12v7H11zM24 17h12v7H24z", w: 2.4 }, dot(30, 33, 3), { d: "M14 43h20", w: 4 }],
  },
  glouton: { shapes: [{ d: "M13 21h22l-3 22H16z" }, { d: "M20 22l1 20M28 22l-1 20", w: 2 }, dot(17, 16, 5), dot(25, 12, 5.5), dot(32, 17, 5)] },
  demenagement: { shapes: [{ d: "M10 5h28v38H10z" }, { d: "M16 13h16M16 20h16M16 27h9", w: 2.4 }, { d: "M18 35l4 4 9-9" }] },
  "2048": { shapes: [{ d: box(5, 5, 38, 38, 8) }], text: "2048" },
  "saute-nuages": { shapes: [{ d: "M12 38a7 7 0 0 1 1-13.9A9 9 0 0 1 30 22a6 6 0 0 1 6 6 5 5 0 0 1-1 10z" }, { d: "M38 18V6M33 11l5-5 5 5" }] },
  pigeon: {
    shapes: [
      { d: "M6 0v14M6 30v18M42 0v8M42 24v24", w: 5, opacity: 0.55 },
      dot(24, 21, 9, 8),
      { d: "M16 21c-4 3-7 2-9-1 3-1 6-1 9 1z", w: 0, fill: true },
      dot(29, 19, 1.6, 1.6, EYE),
      { d: "M33 21l5 1.5-5 1.5", w: 1.5, fill: true, color: BEAK },
    ],
  },
  buffet: {
    shapes: [
      { d: "M5 28h38" },
      dot(20, 9, 5),
      { d: "M20 18l1 7", w: 8 },
      { d: "M17 28l-2 13M22 27h9l-1 12", w: 4 },
      { d: "M38 8l1.6 3.4 3.8.5-2.8 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.8-2.6 3.8-.5z", w: 0, fill: true, color: "#ffd34d" },
    ],
  },
  dindon: {
    shapes: [
      { d: "M8 30c-4-4-4-12 2-16M13 32c-5-2-7-9-3-15M18 33c-4-1-8-6-6-13", w: 2.4 },
      dot(22, 31, 10, 8),
      { d: "M30 26l5-9", w: 4 },
      dot(36, 14, 4.5),
      { d: "M39 14l5 1-5 2", w: 1.5, fill: true, color: BEAK },
      { d: "M37 18v4", color: "#ff4d5e" },
      dot(37, 12.8, 1, 1, EYE),
      { d: "M18 39v6M26 39v6", w: 2.4 },
    ],
  },
};

/** What a shape becomes in metal: « bright » or « deep » for its inside and its line, null for none. A dark detail (an eye) stays deep. */
export const inMetal = (s: LogoShape): { fill: "bright" | "deep" | null; line: "bright" | "deep" | null } => {
  const tone = s.color === EYE ? "deep" : "bright";
  return { fill: s.fill ? tone : s.d.endsWith("z") ? "deep" : null, line: s.w === 0 ? null : tone };
};
/** From the game's id as it is in the database. */
export const logoOf = (game: string): Logo | undefined => (LOGOS as Record<string, Logo>)[game];
