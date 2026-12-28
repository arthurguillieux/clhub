/** The cats and the fish of a home; its dogs are older (house.ts). */
export interface Pet {
  n: string;
  /** Its coat, or its kind. */
  c: number;
}
export const MAX_CATS = 3;
export const MAX_FISH = 6;

/** The cats' coats: main colour, light parts, stripes or points, eyes. */
export const CAT_COATS = [
  ["#e08a3c", "#f7d9b0", "#b8621f", "#7fc46a"],
  ["#25232b", "#3a3743", "#17151c", "#f0c04a"],
  ["#8f97a6", "#c3c8d2", "#69707e", "#f0a83c"],
  ["#f4eee4", "#ffffff", "#e3d8c6", "#6fb6e8"],
  ["#8a6a4a", "#d9bd97", "#4f3a27", "#9ccc5a"],
  ["#e9dcc6", "#f6eee0", "#5a4234", "#58a8f0"],
  ["#f3ebe0", "#e08a3c", "#2b2830", "#7fc46a"],
] as const;
export const CAT_NAMES = ["Roux", "Noir", "Gris", "Blanc", "Tigré", "Siamois", "Trois couleurs"];

/** The fish: body, fins, bands. */
export const FISH = [
  ["#ff7a29", "#ffb066", "#ff9a4a"],
  ["#ff8a1f", "#1d1c22", "#ffffff"],
  ["#2f6fe0", "#ffd23f", "#16306e"],
  ["#8a4fd8", "#c79af5", "#5f2fa8"],
  ["#ffcf33", "#ffe88a", "#e8a81f"],
  ["#e84a6f", "#ffb3c4", "#b82a50"],
] as const;
export const FISH_NAMES = ["Poisson rouge", "Poisson-clown", "Chirurgien bleu", "Combattant violet", "Poisson doré", "Poisson corail"];

/** What fish live in, and how many are at ease there. */
export const TANKS: Record<string, number> = { bocal: 2, aqua: 6, grandaqua: 8 };
export const isTank = (k: string) => Object.hasOwn(TANKS, k);

/** Which fish swim in which tank (its place in `items`): each in the emptiest one. A tank placed before one could adopt keeps the three it was drawn with. */
export function shoals(items: { k: string }[], fish: Pet[] | undefined): Map<number, Pet[]> {
  const out = new Map<number, Pet[]>();
  items.forEach((o, j) => isTank(o.k) && out.set(j, []));
  if (!fish) {
    for (const [j, l] of out) l.push(...[0, 4, 2].slice(0, items[j]!.k === "bocal" ? 1 : 3).map((c) => ({ n: "", c })));
    return out;
  }
  const tanks = [...out.keys()];
  for (const f of fish) {
    const j = tanks.reduce<number | null>((b, t) => (b == null || out.get(t)!.length / TANKS[items[t]!.k]! < out.get(b)!.length / TANKS[items[b]!.k]! ? t : b), null);
    if (j != null) out.get(j)!.push(f);
  }
  return out;
}

const mixed = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
/** The one that belongs to everybody, a she-cat, and the mayor: she has her own little house in the children's park (playground.ts). */
export const VILLAGE_CAT = { id: "chat-du-village", n: "Mme la Maire", c: 6 };
/** She can't say her s. */
export const MOTTO = "La République, ch'est moi.";
export const SPEECHES = [MOTTO, "Ch'est noté. Ch'est claché.", "Votez pour moi. Ch'est obligatoire.", "Che village est à moi. Vous pouvez rechter.", "La chieste est un droit.", "Churtout, ne changez rien.", "Mrrr. La chéance est levée."];
/** How long a cat stays somewhere before it changes its mind. */
export const CAT_STAYS = 11 * 60_000;
/**
 * Where a cat is at this moment, the same on every screen: at home, out in the village, or gone to someone else's.
 * `home`: its own, among `homes`; null for the one that belongs to everybody. At night it sleeps at home.
 */
export function catWhere(id: string, home: string | null, homes: string[], at: number, hour: number): "out" | string {
  if (hour >= 22 || hour < 7) return home ?? "out";
  const slot = Math.floor(at / CAT_STAYS);
  const r = mixed(`${id}:${slot}`);
  if (home && r < 0.4) return home;
  if (r < (home ? 0.75 : 0.5)) return "out";
  const others = homes.filter((h) => h !== home);
  return others.length ? others[Math.floor(mixed(`${slot}/${id}`) * others.length)]! : (home ?? "out");
}
