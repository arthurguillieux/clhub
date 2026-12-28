/**
 * The goats of the village: they live in their meadow behind the houses, and each member may look after one. They want
 * for nothing: who doesn't come for a month finds theirs as cheerful as ever, and as badly behaved.
 */
export const COATS = {
  blanche: { n: "Blanche", c: "#f4efe6", d: "#d9cfc0" },
  creme: { n: "Crème", c: "#e6cfa2", d: "#b88d55" },
  rousse: { n: "Rousse", c: "#b96a3a", d: "#6d3a20" },
  brune: { n: "Brune", c: "#6b4a34", d: "#35241a" },
  grise: { n: "Grise", c: "#9a9aa4", d: "#55555f" },
  noire: { n: "Noire", c: "#33313a", d: "#17161c" },
  tachetee: { n: "Tachetée", c: "#f4efe6", d: "#5a3b28" },
} as const satisfies Record<string, { n: string; c: string; d: string }>;
export const HORNS = { petites: "Petites", courbees: "Courbées", enroulees: "Enroulées", aucune: "Sans cornes" } as const;
export const COLLARS = {
  cloche: { n: "Cloche dorée", c: "#c9962f" },
  rouge: { n: "Foulard rouge", c: "#d23c4a" },
  vert: { n: "Foulard vert", c: "#2fae7a" },
  bleu: { n: "Foulard bleu", c: "#3f7fd6" },
  fleurs: { n: "Collier de fleurs", c: "#ff8fb0" },
  rien: { n: "Rien du tout", c: "" },
} as const satisfies Record<string, { n: string; c: string }>;
export type CoatKey = keyof typeof COATS;
export type HornKey = keyof typeof HORNS;
export type CollarKey = keyof typeof COLLARS;
export interface GoatLook {
  coat: CoatKey;
  horns: HornKey;
  collar: CollarKey;
}
export interface Goat {
  id: string;
  name: string;
  look: GoatLook;
  /** Who looks after it: a member's id; null: the village's own, or one whose friend has left the club. */
  by: string | null;
  /** Arrived today: it stays in the meadow, for its friend to see it there. */
  fresh?: boolean;
}
const among = <K extends string>(all: Record<K, unknown>, v: unknown, usual: K): K => (typeof v === "string" && Object.hasOwn(all, v) ? (v as K) : usual);
export function readGoat(v: unknown): GoatLook {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Record<keyof GoatLook, unknown>>;
  return { coat: among(COATS, o.coat, "blanche"), horns: among(HORNS, o.horns, "petites"), collar: among(COLLARS, o.collar, "cloche") };
}
export const GOAT_NAME = 20;
export const cleanName = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, GOAT_NAME).trim() : "");

/** Those of the village, there from the first day: nobody comes to an empty meadow. */
export const OURS: Goat[] = [
  { id: "roquefort", name: "Roquefort", look: { coat: "tachetee", horns: "courbees", collar: "cloche" }, by: null },
  { id: "crottin", name: "Crottin", look: { coat: "creme", horns: "petites", collar: "rouge" }, by: null },
  { id: "chavignol", name: "Chavignol", look: { coat: "noire", horns: "enroulees", collar: "fleurs" }, by: null },
];
export const isOurs = (id: string) => OURS.some((g) => g.id === id);

/** The meadow, its gate to the west, and what they climb on: the middle of its top, and how high it is. */
export const MEADOW = { x0: 35, y0: -16, x1: 49, y1: -8 } as const;
export const GATE: [number, number][] = [[35, -12], [35, -11]];
export const PERCHES = [
  { x: 46, y: -14, up: 0.62 },
  { x: 45, y: -14, up: 1.05 },
  { x: 45, y: -15, up: 0.5 },
  { x: 39, y: -15, up: 1.42 },
  { x: 47, y: -10, up: 0.42 },
] as const;
/** The rack of hay: its middle cell is taken, they eat around it. */
export const HAY: [number, number] = [41, -11];
export const SIGN: [number, number] = [34, -13];
export function meadowBlocks(): string[] {
  const { x0, y0, x1, y1 } = MEADOW;
  const out = [...PERCHES.map((p) => `${p.x},${p.y}`), "40,-15", HAY + "", `${HAY[0] + 1},${HAY[1]}`, SIGN + ""];
  for (let x = x0; x < x1; x++) out.push(`${x},${y0}`, `${x},${y1 - 1}`);
  for (let y = y0; y < y1; y++) out.push(`${x0},${y}`, `${x1 - 1},${y}`);
  return out.filter((c) => !GATE.some((g) => g + "" === c));
}
export const inMeadow = (x: number, y: number) => x > MEADOW.x0 && x < MEADOW.x1 - 1 && y > MEADOW.y0 && y < MEADOW.y1 - 1;

/** Each day one of them is out, where it has no business: over the fence in the night, back by itself the next one. */
export const OUTINGS = [
  { x: 18, y: 24, up: 0.78, where: "debout sur une table du salon de thé" },
  { x: 25, y: 24, up: 0, where: "sur la place, à lire les nouveautés du panneau" },
  { x: 21, y: -11, up: 0, where: "dans le potager, l'air innocent" },
  { x: 17, y: -24, up: 0.12, where: "au bout du ponton, à regarder les poissons" },
  { x: 39, y: -26, up: 0, where: "tout en haut de la colline, pour la vue" },
  { x: 1, y: -27, up: 0, where: "dans la clairière, avec les animaux de la forêt" },
] as const;
export function outing(all: Pick<Goat, "id" | "fresh">[], day: string): { id: string; at: (typeof OUTINGS)[number] } | null {
  const goats = all.filter((g) => !g.fresh);
  if (!goats.length) return null;
  const n = Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  // Each in turn, and never twice in a row at the same place.
  return { id: goats[n % goats.length]!.id, at: OUTINGS[(n + Math.floor(n / (goats.length * OUTINGS.length))) % OUTINGS.length]! };
}

/** What is known of its character: the same for good. */
const TRAITS = [
  "Passe-temps favori : regarder les gens travailler.",
  "Elle a mangé trois écriteaux et une moitié de carte postale.",
  "Elle répond à son nom, mais seulement quand ça l'arrange.",
  "Championne du monde de l'escalade d'abri de jardin.",
  "Elle ne ronfle pas. Elle « réfléchit fort ».",
  "On la dit très intelligente. Surtout elle.",
  "Son rêve : goûter la nappe du salon de thé.",
  "Elle a peur des papillons, et d'eux seuls.",
  "Elle connaît le code de la barrière. Il n'y a pas de code.",
  "Elle préfère le foin de la veille, plus « affiné ».",
  "Elle n'a jamais perdu un concours de regards.",
  "Elle a un avis sur tout, et l'exprime en un seul mot.",
];
export function traitOf(id: string): string {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TRAITS[h % TRAITS.length]!;
}
