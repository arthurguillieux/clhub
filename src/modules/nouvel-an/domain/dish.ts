/** The words of a dish's sheet, and of the shared shopping's aisles. Pure. */

export const DISH_CATEGORIES = ["Apéro", "Entrée", "Plat", "Accompagnement", "Fromage", "Dessert", "Boisson", "Autre"] as const;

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
