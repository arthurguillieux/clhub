/** The garden gnomes one makes in L'Atelier: every part that can be chosen, and what is kept of one: a word, a sign per part, that goes with it wherever it stands (Placed.n). */

const TONES: [string, string][] = [
  ["Rouge", "#d9343f"], ["Vert", "#2f9e6b"], ["Bleu", "#3f7fe0"], ["Violet", "#8f57c9"], ["Ocre", "#f0a93a"], ["Rose", "#f08fb4"],
  ["Turquoise", "#4fb8b0"], ["Orange", "#f07a35"], ["Marron", "#8a5a35"], ["Noir", "#2b2b3a"], ["Blanc", "#f4f0e6"], ["Or", "#e2b04a"],
];
const BEARD_TONES: [string, string][] = [["Blanche", "#ffffff"], ["Grise", "#b4b8c4"], ["Rousse", "#d9733a"], ["Blonde", "#f0cf7a"], ["Brune", "#6b4226"], ["Noire", "#2e2a33"], ["Bleue", "#5b9fe8"], ["Rose", "#ff9ac4"]];
const SKINS: [string, string][] = [["Claire", "#f6cfae"], ["Rosée", "#f2b596"], ["Dorée", "#dba06c"], ["Brune", "#a9683c"], ["Foncée", "#6f432a"], ["De pierre", "#a9abb0"]];

/** In the order of the signs: a part may only be added at the end, and a choice at the end of its line. */
export const PARTS = [
  { k: "hat", title: "Chapeau", names: ["Pointu", "Tordu", "Interminable", "Retombant", "Champignon", "Casserole", "De paille", "À pompon"] },
  { k: "hatTone", title: "Couleur du chapeau", tones: TONES },
  { k: "beard", title: "Barbe", names: ["Longue", "En boule", "Tressée", "Fourchue", "Moustache", "Rasé de près"] },
  { k: "beardTone", title: "Couleur de la barbe", tones: BEARD_TONES },
  { k: "face", title: "Humeur", names: ["Content", "Ronchon", "Endormi", "Clin d'œil", "Étonné", "En vacances"] },
  { k: "skin", title: "Teint", tones: SKINS },
  { k: "coat", title: "Habit", names: ["Uni", "À boutons", "Rayé", "À pois", "Salopette", "Un cœur"] },
  { k: "coatTone", title: "Couleur de l'habit", tones: TONES },
  { k: "legsTone", title: "Pantalon et détails", tones: TONES },
  { k: "pose", title: "Pose", names: ["Debout", "Bras en l'air", "Assis", "En tailleur", "Allongé"] },
  { k: "held", title: "Avec lui", names: ["Rien", "Une pelle", "Un arrosoir", "Une lanterne", "Une canne à pêche", "Un tournesol", "Une chope", "Un ukulélé", "Une manette", "Une épée"] },
  { k: "base", title: "Il est posé sur", names: ["Rien", "De l'herbe", "Une souche", "Des galets", "Un socle doré", "Un nénuphar"] },
  { k: "size", title: "Taille", names: ["Petit", "Moyen", "Grand"] },
] as const satisfies readonly { k: string; title: string; names?: readonly string[]; tones?: readonly (readonly [string, string])[] }[];

export type GnomePart = (typeof PARTS)[number]["k"];
export type GnomeLook = Record<GnomePart, number>;
export const choicesOfPart = (p: (typeof PARTS)[number]): number => ("tones" in p ? p.tones.length : p.names.length);
export const toneOf = (k: GnomePart, v: number): string => {
  const p = PARTS.find((q) => q.k === k)!;
  return "tones" in p ? (p.tones[v] ?? p.tones[0]!)[1] : "#ffffff";
};

/** One of a member's gnomes. */
export interface Gnome {
  id: string;
  name: string;
  code: string;
}
export const GNOME_NAME = 24;
/** Far more than a garden holds: only so that nobody fills the disk. */
export const MAX_GNOMES = 300;
export const cleanGnomeName = (raw: unknown): string => (typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, GNOME_NAME).trim() : "");

/** Anything becomes a gnome one can draw: what isn't known is the first of its line. */
export function readGnome(code: unknown): GnomeLook {
  const s = typeof code === "string" ? code : "";
  return Object.fromEntries(PARTS.map((p, i) => {
    const v = parseInt(s[i] ?? "0", 36);
    return [p.k, v >= 0 && v < choicesOfPart(p) ? v : 0];
  })) as GnomeLook;
}
export const writeGnome = (look: GnomeLook): string => PARTS.map((p) => look[p.k].toString(36)).join("");
export const cleanCode = (code: unknown): string => writeGnome(readGnome(code));
/** `roll(n)`: a number under n. */
export const randomGnome = (roll: (n: number) => number): GnomeLook => Object.fromEntries(PARTS.map((p) => [p.k, roll(choicesOfPart(p))])) as GnomeLook;
/** The one that waits on the turntable: red hat, white beard, blue coat, as everybody knows them. */
export const FIRST_GNOME: GnomeLook = readGnome("0000001280011");

// ───────── How high he stands (engine/gnome.js draws him so; engine/gnome.test.ts measures) ─────────

export const SIZES = [0.62, 0.8, 1.02];
/** How far each thing hangs below his hand, and how far it goes above. */
export const DROP = [0, 0.46, 0.2, 0.21, 0.12, 0.32, 0.05, 0.21, 0.05, 0.08];
const REACH = [0, 0.28, 0, 0.01, 0.47, 0.42, 0.12, 0.2, 0.05, 0.51];
const HAT = [0.48, 0.5, 0.86, 0.41, 0.25, 0.15, 0.14, 0.29];
const BASE = [0, 0.035, 0.21, 0.085, 0.175, 0.03];
/** Lying down, the top of each hat. */
const LYING = [0.56, 0.62, 0.71, 0.55, 0.64, 0.58, 0.63, 0.55];
const [UP, HAND] = [[0.36, 0.36, 0.2, 0.22], [0.04, 0.36, 0.05, -0.05]];
export function gnomeHeight(code?: string): number {
  const g = readGnome(code);
  const top = g.pose === 4 ? Math.max(LYING[g.hat]!, g.held ? (DROP[g.held]! + REACH[g.held]!) * 0.9 : 0) : Math.max(UP[g.pose]! + 0.27 + 1.12 * (0.172 + HAT[g.hat]!), Math.max(UP[g.pose]! + HAND[g.pose]!, DROP[g.held]!) + REACH[g.held]!);
  return SIZES[g.size]! * (BASE[g.base]! + top);
}

const NAMES = ["Tirebouchon", "Mousseron", "Bougonneau", "Pissenlit", "Brindille", "Rascasse", "Boutefeu", "Grelot", "Ciboulette", "Marmiton", "Croquenot", "Patapouf", "Sifflotin", "Ronflette", "Bigorneau", "Trompette", "Cornichon", "Baluchon", "Farfadot", "Topinambour"];
/** A name for the next one, that none of mine has yet. */
export function nameFor(mine: readonly { name: string }[], roll: (n: number) => number): string {
  const free = NAMES.filter((n) => !mine.some((g) => g.name === n));
  return free.length ? free[roll(free.length)]! : `${NAMES[roll(NAMES.length)]!} ${mine.length + 1}`;
}

interface Holding {
  k: string;
  n?: string;
}
interface Holder<P extends Holding> {
  items: P[];
  yard: P[];
  store: P[];
  ystore: P[];
  top?: { items: P[] };
}
/** In a house, wherever they stand or wait: those that look like `from` now look like `to`; null: they go. */
export function changeGnomes<P extends Holding, H extends Holder<P>>(h: H, from: string, to: string | null): H {
  const each = (all: P[]) => all.flatMap((o) => (o.k !== "nain" || o.n !== from ? [o] : to === null ? [] : [{ ...o, n: to }]));
  return { ...h, ...(h.top ? { top: { ...h.top, items: each(h.top.items) } } : {}), items: each(h.items), yard: each(h.yard), store: each(h.store), ystore: each(h.ystore) };
}
export const holdsGnome = <P extends Holding>(h: Holder<P>, code: string): boolean => [h.items, h.top?.items ?? [], h.yard, h.store, h.ystore].some((all) => all.some((o) => o.k === "nain" && o.n === code));
