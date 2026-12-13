import { plain } from "./people";
import type { PriceFor, Rule } from "./plan";

/** The menus' arithmetic and words, pure: what a dish costs, the shopping list, the recipe it becomes. */

export interface Ingredient {
  id: string;
  dishId: string | null;
  name: string;
  rule: Rule;
  ratio: number;
  unit: string;
  packPriceCents: number | null;
  priceFor: PriceFor;
  guestId: string | null;
  bought: boolean;
  category?: string;
  need: { units: number; costCents: number | null };
}
export interface DishPrice {
  pricing: "ingredient" | "dish";
  priceCents: number | null;
  pricePerPerson: boolean;
}

/** One price for the dish (for all, or for each at the table), or the sum of its ingredients. */
export function dishCost(d: DishPrice, ingredients: Pick<Ingredient, "need">[], diners: number): number {
  if (d.pricing === "dish") return d.pricePerPerson ? (d.priceCents ?? 0) * diners : (d.priceCents ?? 0);
  return ingredients.reduce((a, i) => a + (i.need.costCents ?? 0), 0);
}

/** « 3,4 kg », « 12 ». */
export const quantity = (units: number, unit: string) => `${units.toLocaleString("fr-FR", { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`;

export interface ShoppingLine {
  key: string;
  name: string;
  unit: string;
  units: number;
  itemIds: string[];
  dishes: string[];
  /** Who takes care of it: one person for the whole line, or nobody yet. */
  guestIds: string[];
  bought: boolean;
  category: string;
}

/** The shopping list: the same thing in two dishes is one line, its quantities added up. */
export function shopping(ingredients: Ingredient[], dishName: (id: string | null) => string): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>();
  for (const i of ingredients) {
    if (i.need.units <= 0) continue;
    const key = `${plain(i.name)}|${plain(i.unit)}`;
    const line = lines.get(key) ?? { key, name: i.name, unit: i.unit, units: 0, itemIds: [], dishes: [], guestIds: [], bought: true, category: i.category ?? "" };
    line.category ||= i.category ?? "";
    line.units += i.need.units;
    line.itemIds.push(i.id);
    const dish = dishName(i.dishId);
    if (dish && !line.dishes.includes(dish)) line.dishes.push(dish);
    if (i.guestId && !line.guestIds.includes(i.guestId)) line.guestIds.push(i.guestId);
    line.bought &&= i.bought;
    lines.set(key, line);
  }
  return [...lines.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

/** A dish as a page of the recipe book: its quantities as they were bought, the steps left to its author. */
export function dishAsRecipe(d: { name: string; ingredients: Pick<Ingredient, "name" | "unit" | "need">[] }, diners: number, title: string) {
  return {
    title: d.name,
    servings: diners > 0 ? diners : null,
    ingredients: d.ingredients.length ? d.ingredients.map((i) => (i.need.units > 0 ? `${quantity(i.need.units, i.unit)} · ${i.name}` : i.name)).join("\n") : "À compléter",
    instructions: `Servi au ${title}. Les étapes sont à compléter : « Modifier » en haut de la page.`,
  };
}
