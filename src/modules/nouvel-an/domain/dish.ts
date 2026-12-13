/** The words of the sheet of what someone brings (a dish, a drink, a game…), and of the shared shopping's aisles. Pure. */

export const DISH_CATEGORIES = ["Apéro", "Entrée", "Plat", "Accompagnement", "Fromage", "Dessert", "Autre"] as const;

export const NEEDS = [
  { id: "oven", label: "Four" },
  { id: "hob", label: "Plaques" },
  { id: "microwave", label: "Micro-ondes" },
  { id: "fridge", label: "Frigo" },
  { id: "freezer", label: "Congélateur" },
] as const;

export const SUITS = [
  { id: "vegetarian", label: "Végétarien" },
  { id: "vegan", label: "Végan" },
  { id: "gluten_free", label: "Sans gluten" },
  { id: "lactose_free", label: "Sans lactose" },
  { id: "nut_free", label: "Sans fruits à coque" },
] as const;

export const AISLES = ["Fruits et légumes", "Frais", "Viandes et poissons", "Boulangerie", "Épicerie", "Surgelés", "Boissons", "Ménage et déco", "Autre"] as const;

export type Scope = "common" | "mine" | "dish";

export const known = (list: readonly { id: string }[], ids: string[]) => list.map((x) => x.id).filter((id) => ids.includes(id));

/** What can be brought, and what each sheet asks. « needs » are said in the kind's own words. */
export const KINDS: { id: Kind; label: string; short: string; icon: string; needsTitle: string; needs: { id: string; label: string }[]; suitsTitle: string; suits: { id: string; label: string }[]; amount: string; amountHint: string; noteHint: string }[] = [
  { id: "dish", label: "Un plat que je prépare", short: "Plat", icon: "🍲", needsTitle: "Il faut sur place", needs: [...NEEDS], suitsTitle: "Convient à", suits: [...SUITS], amount: "", amountHint: "", noteHint: "Contient des œufs, à sortir une heure avant…" },
  { id: "ready", label: "À manger, tout prêt", short: "À manger", icon: "🥖", needsTitle: "À garder", needs: [{ id: "fridge", label: "Au frigo" }, { id: "freezer", label: "Au congélateur" }], suitsTitle: "Convient à", suits: [...SUITS], amount: "Combien ?", amountHint: "3 paquets", noteHint: "Des tortillas et du houmous…" },
  { id: "drink", label: "À boire", short: "À boire", icon: "🍾", needsTitle: "À garder", needs: [{ id: "fridge", label: "Au frais" }], suitsTitle: "C'est", suits: [{ id: "alcohol", label: "Avec alcool" }, { id: "alcohol_free", label: "Sans alcool" }], amount: "Combien ?", amountHint: "6 bouteilles", noteHint: "Un crémant, un jus de pomme…" },
  { id: "game", label: "Un jeu", short: "Jeu", icon: "🎲", needsTitle: "", needs: [], suitsTitle: "", suits: [], amount: "Joueurs", amountHint: "4 à 8", noteHint: "Je connais les règles, parfait pour l'apéro…" },
  { id: "other", label: "Autre chose", short: "Autre", icon: "🎁", needsTitle: "", needs: [], suitsTitle: "", suits: [], amount: "Combien ?", amountHint: "2", noteHint: "Une enceinte, des guirlandes, des serviettes…" },
];
export type Kind = "dish" | "ready" | "drink" | "game" | "other";
export const KIND_IDS = ["dish", "ready", "drink", "game", "other"] as const satisfies readonly Kind[];

export const kindOf = (id: string) => KINDS.find((k) => k.id === id);

export interface SheetFields {
  name: string;
  /** Kind, or "" while nobody said (an idea). */
  kind: Kind | "";
  category: string;
  parts: number | null;
  needs: string[];
  suits: string[];
  /** In their words: « 6 bouteilles », « 4 à 8 » players. */
  amount: string;
  duration: string;
  note: string;
  steps: string;
}

/** A sheet as it is kept: only what its kind asks (a game has no oven). The recipe stays, never lost by a wrong pick. */
export function tidySheet(s: SheetFields): SheetFields {
  const k = kindOf(s.kind);
  const dish = !k || k.id === "dish";
  return {
    name: s.name.trim().slice(0, 120),
    kind: k?.id ?? "",
    category: dish && (DISH_CATEGORIES as readonly string[]).includes(s.category) ? s.category : "",
    parts: dish ? s.parts : null,
    needs: known(k?.needs ?? NEEDS, s.needs),
    suits: known(k?.suits ?? SUITS, s.suits),
    amount: dish ? "" : s.amount.trim(),
    duration: k?.id === "game" ? s.duration.trim() : "",
    note: s.note.trim(),
    steps: s.steps.trim(),
  };
}

/** Its line under the name: « Jeu · 4 à 8 joueurs · 30 min ». */
export function sheetLine(d: Omit<SheetFields, "name" | "note" | "steps">): string[] {
  const k = kindOf(d.kind);
  const amount = d.amount && k?.id === "game" && !/joueu/i.test(d.amount) ? `${d.amount} joueurs` : d.amount;
  const traits = k?.id === "drink" ? k.suits.filter((s) => d.suits.includes(s.id)).map((s) => s.label) : [];
  return [d.category || (k?.short ?? ""), d.parts ? `${d.parts} parts` : "", amount, d.duration, ...traits, ...(k?.needs ?? NEEDS).filter((n) => d.needs.includes(n.id)).map((n) => n.label)].filter(Boolean);
}

/** Something with a recipe in it: a dish, or whatever was given ingredients or steps. */
export const isCooked = (d: { kind: string; steps: string; ingredients: unknown[] }) => d.kind === "dish" || !!d.steps || d.ingredients.length > 0;
