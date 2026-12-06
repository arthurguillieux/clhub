import { test, expect } from "@playwright/test";

/** What I add, I can take away myself: a nouvel an from the list, a recipe and its gluten-free version. No admin mode anywhere. */
test("deleting a nouvel an, from the list", async ({ page }) => {
  const stamp = Date.now();
  await page.goto("/celebrer/nouvel-an");
  await page.getByLabel("Titre").fill(`Essai ${stamp}`);
  await page.getByLabel("Du").fill("2027-12-31");
  await page.getByLabel("Au").fill("2028-01-01");
  const from = page.getByLabel("À partir de");
  if (await from.count()) await from.selectOption("");
  await page.getByRole("button", { name: "Préparer ce nouvel an" }).click();
  await expect(page.getByRole("heading", { name: `Essai ${stamp}` })).toBeVisible();
  // It's in the Réglages…
  await page.getByRole("navigation", { name: "Organisation" }).getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByRole("button", { name: "Supprimer ce nouvel an" })).toBeVisible();
  // …and on the list.
  await page.goto("/celebrer/nouvel-an");
  const row = page.getByRole("listitem").filter({ hasText: `Essai ${stamp}` });
  await row.getByRole("button", { name: "Supprimer ce nouvel an" }).click();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/nye-suppr.png`, fullPage: true });
  await row.getByRole("button", { name: "Garder le nouvel an" }).click();
  await row.getByRole("button", { name: "Supprimer ce nouvel an" }).click();
  await row.getByRole("button", { name: "Supprimer le nouvel an", exact: true }).click();
  await expect(page.getByText(`« Essai ${stamp} » supprimé`)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: `Essai ${stamp}` })).toHaveCount(0);
});

test("a recipe with its gluten-free version, then without it, then gone", async ({ page }) => {
  const title = `Cake ${Date.now()}`;
  await page.goto("/recettes/new");
  await page.getByLabel("Nom de la recette *").fill(title);
  await page.getByLabel("Ingrédients *", { exact: true }).fill("200 g de farine de blé\n3 œufs");
  await page.getByLabel("Préparation *", { exact: true }).fill("1. Mélanger.\n2. Cuire.");
  await page.getByRole("button", { name: "Ajouter une version sans gluten" }).click();
  // It starts from what was typed.
  await expect(page.getByLabel("Ingrédients sans gluten *")).toHaveValue("200 g de farine de blé\n3 œufs");
  await page.getByLabel("Ingrédients sans gluten *").fill("200 g de farine de riz\n3 œufs");
  await page.getByLabel(/Préparation sans gluten/).fill("1. Mélanger.\n2. Laisser reposer.\n3. Cuire.");
  await page.getByRole("button", { name: "Ajouter au carnet" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("200 g de farine de blé")).toBeVisible();
  await page.getByRole("button", { name: "Sans gluten", exact: true }).click();
  await expect(page.locator("mark", { hasText: "200 g de farine de riz" })).toBeVisible();
  await expect(page.locator("mark", { hasText: "Laisser reposer" })).toBeVisible();
  await expect(page.locator("mark", { hasText: "Cuire" })).toHaveCount(0);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/recette-sg.png`, fullPage: true });

  // The « Sans gluten » filter finds it, and opens that version.
  await page.goto("/recettes?diet=sans-gluten");
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("button", { name: "Sans gluten", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Taken away when editing, the recipe itself stays.
  await page.getByRole("link", { name: "Modifier" }).click();
  await page.getByRole("button", { name: "Retirer la version sans gluten" }).click();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("200 g de farine de blé")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sans gluten", exact: true })).toHaveCount(0);

  // I delete my own recipe.
  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await page.getByRole("button", { name: "Supprimer la recette" }).click();
  await expect(page).toHaveURL(/\/recettes$/);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
});
