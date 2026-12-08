import { pgTable, uuid, text, integer, timestamp, primaryKey, smallint, jsonb } from "drizzle-orm/pg-core";
import { member } from "./member";

/**
 * "Nos recettes" (docs/01-produit.md §3) — le livre de recettes du club, à
 * plusieurs mains : un membre ajoute une recette, tout le monde la consulte,
 * note et commente. Matériel/temps façon Jow — prépa et cuisson séparés,
 * pas de découpe en étapes chronométrées, ce n'est pas l'ambition ici.
 */
export const recipe = pgTable("recipe", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdById: uuid("created_by_id")
    .notNull()
    .references(() => member.id),
  title: text("title").notNull(),
  equipment: text("equipment"),
  servings: integer("servings"),
  // What this recipe is suitable for/free of (see core/dietaryTags.ts) — lets
  // "j'ai besoin d'une recette sans gluten" be an actual filter, not just text.
  dietaryTags: jsonb("dietary_tags").notNull().default([]),
  prepMinutes: integer("prep_minutes"),
  cookMinutes: integer("cook_minutes"),
  ingredients: text("ingredients").notNull(),
  instructions: text("instructions").notNull(),
  // Its « version sans gluten », when its author wrote one: the whole list again with the flours changed, and
  // the steps too when they differ (null: the same steps). No ingredients here: no such version.
  gfIngredients: text("gf_ingredients"),
  gfInstructions: text("gf_instructions"),
  // Served at one of the club's New Years (its title, « Nouvel an 2026 »): the « Nouvel an » shelf of the recipes.
  newYear: text("new_year"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One review per member, updatable — not a running log of every opinion someone's ever had. */
export const recipeReview = pgTable(
  "recipe_review",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipe.id),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id),
    rating: smallint("rating").notNull(), // 1-5
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.recipeId, table.memberId] })],
);

export type Recipe = typeof recipe.$inferSelect;
export type NewRecipe = typeof recipe.$inferInsert;
export type RecipeReview = typeof recipeReview.$inferSelect;
export type NewRecipeReview = typeof recipeReview.$inferInsert;
