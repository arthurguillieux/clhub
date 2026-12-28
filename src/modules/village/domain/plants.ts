import type { Placed } from "./house";

/** The plants of the house: how they are called in a sentence, and how many days they go without water. */
export const PLANTS: Record<string, { the: string; days: number; does?: "Nettoyer" }> = {
  plante: { the: "la plante verte", days: 5 },
  monstera: { the: "la monstera", days: 7 },
  oxalis: { the: "l'oxalis", days: 3 },
  figuier: { the: "le figuier lyre", days: 7 },
  oiseau: { the: "l'oiseau de paradis", days: 5 },
  palmier: { the: "le palmier", days: 4 },
  fougere: { the: "la fougère", days: 3 },
  calathea: { the: "la calathéa", days: 4 },
  sanse: { the: "la sansevière", days: 12 },
  pilea: { the: "le piléa", days: 5 },
  orchidee: { the: "l'orchidée", days: 8 },
  cactus: { the: "le cactus", days: 16 },
  grasses: { the: "les petites grasses", days: 14 },
  pothos: { the: "le pothos", days: 6 },
  // Not plants, but what grows on their glass is one.
  bocal: { the: "le bocal", days: 5, does: "Nettoyer" },
  aqua: { the: "l'aquarium", days: 7, does: "Nettoyer" },
  grandaqua: { the: "le grand aquarium", days: 9, does: "Nettoyer" },
};
/** What stands in a house, on both floors. */
type Held = Pick<Placed, "k">[] | { items: Pick<Placed, "k">[]; top?: { items: Pick<Placed, "k">[] } };
export const isPlant = (k: string) => Object.hasOwn(PLANTS, k);

/** Each plant of a floor: « monstera#1 » is its second monstera, wherever it is moved; « monstera#u1 », the second one upstairs. */
export function plantsOf(items: Pick<Placed, "k">[], floor: "" | "u" = ""): Map<string, number> {
  const seen: Record<string, number> = {};
  const out = new Map<string, number>();
  items.forEach(({ k }, j) => {
    if (isPlant(k)) out.set(`${k}#${floor}${(seen[k] = (seen[k] ?? -1) + 1)}`, j);
  });
  return out;
}

/** Those of the whole house. */
export const plantIds = (h: Held): string[] => (Array.isArray(h) ? [...plantsOf(h).keys()] : [...plantsOf(h.items).keys(), ...plantsOf(h.top?.items ?? [], "u").keys()]);

/** Never more a day in one house, however many it has and however long nobody came: a gesture, not a chore. */
export const A_DAY = 3;
const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
/** Which plants would like some water today; `watered`: the last day of each. The one that has waited longest first. */
export function thirsty(held: Held, watered: Record<string, string>, day: string): string[] {
  const today = dayNumber(day);
  const ids = plantIds(held);
  const done = ids.filter((id) => watered[id] === day).length;
  return ids
    .map((id) => {
      const { days, does } = PLANTS[id.split("#")[0]!]!;
      // Never seen to: a plant that arrives is thirsty, an aquarium is clean.
      return { id, late: watered[id] ? today - dayNumber(watered[id]) - days : does ? -1 : 0 };
    })
    .filter((p) => p.late >= 0)
    .sort((a, b) => b.late - a.late)
    .slice(0, Math.max(0, A_DAY - done))
    .map((p) => p.id);
}
