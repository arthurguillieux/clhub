import { test, expect } from "@playwright/test";
import { Client } from "pg";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/** « Quiz et buzzer »: I write a quiz, publish it, play it alone, and my first go is the ranked one. */
test("writing and playing a quiz", async ({ page }) => {
  const stamp = Date.now();
  const title = `Géo ${stamp}`;
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  try {
    await page.goto("/jeux/quiz");
    await page.getByRole("link", { name: "Écrire un quiz" }).first().click();
    await page.getByLabel("Titre du quiz *").fill(title);
    await page.getByRole("button", { name: "Créer le quiz et ajouter des questions" }).click();
    await expect(page).toHaveURL(/\/jeux\/quiz\/[0-9a-f-]{36}\/modifier$/);
    const quizId = page.url().split("/").slice(-2)[0]!;

    // An empty quiz can't be published.
    await page.getByRole("button", { name: "Publier le quiz" }).click();
    await expect(page.getByText("Ajoute au moins une question avant de publier.")).toBeVisible();

    // A free-answer question.
    const add = page.locator("section", { has: page.getByRole("heading", { name: "Ajouter une question" }) });
    await add.getByLabel("La question *").fill("Capitale de la France ?");
    await add.getByLabel("Format de la réponse").selectOption("text");
    await add.getByLabel("Les réponses acceptées, une par ligne *").fill("Paris");
    await add.getByRole("button", { name: "Ajouter la question" }).click();
    await expect(page.getByText("1. Capitale de la France ?")).toBeVisible();

    // A true-or-false one, 50 points.
    await add.getByLabel("La question *").fill("La Terre est plate");
    await add.getByLabel("Format de la réponse").selectOption("truefalse");
    await add.getByLabel("Fausse").check();
    await add.getByLabel("Points").fill("50");
    await add.getByRole("button", { name: "Ajouter la question" }).click();
    await expect.poll(async () => (await db.query("select count(*)::int as n from quiz_question where quiz_id = $1", [quizId])).rows[0].n).toBe(2);

    // Still a draft: its author tries it out, twice, and nothing is written down.
    await page.getByRole("link", { name: "Tester mon quiz" }).click();
    for (const good of [true, false]) {
      await expect(page.getByRole("heading", { name: "Capitale de la France ?" })).toBeVisible();
      await page.getByLabel("Ta réponse").fill(good ? "paris" : "Rome");
      await page.getByRole("button", { name: "Valider" }).click();
      await expect(page.getByText(good ? "Bravo ! +100 points" : "Réponse : Paris")).toBeVisible();
      await page.getByRole("button", { name: "Question suivante" }).click();
      await page.getByRole("button", { name: "Faux", exact: true }).click();
      await page.getByRole("button", { name: "Voir mon score" }).click();
      await expect(page.getByText("rien n'est enregistré")).toBeVisible();
      await expect(page.getByText(good ? "150" : "50", { exact: true })).toBeVisible();
      if (good) await page.getByRole("button", { name: "Refaire le test" }).click();
    }
    expect((await db.query("select count(*)::int as n from quiz_play where quiz_id = $1", [quizId])).rows[0].n).toBe(0);
    await page.getByRole("link", { name: "Revenir à mon quiz" }).click();

    await page.getByRole("button", { name: "Publier le quiz" }).click();
    await expect(page.getByRole("link", { name: "Voir le quiz" })).toBeVisible();

    // Play it: the right answers are not in the page before answering.
    await page.goto(`/jeux/quiz/${quizId}`);
    await page.getByRole("link", { name: "Jouer" }).click();
    await expect(page.getByRole("heading", { name: "Capitale de la France ?" })).toBeVisible();
    expect(await page.content()).not.toContain("Paris");
    await page.getByLabel("Ta réponse").fill("paris");
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.getByText("Bravo ! +100 points")).toBeVisible();
    await page.getByRole("button", { name: "Question suivante" }).click();
    await page.getByRole("button", { name: "Vrai", exact: true }).click();
    await expect(page.getByText("Raté.")).toBeVisible();
    await expect(page.getByText("Réponse : Faux")).toBeVisible();
    await page.getByRole("button", { name: "Voir mon score" }).click();
    await expect(page.getByText("sur 150 points")).toBeVisible();
    await expect(page.getByText("ce score compte au classement")).toBeVisible();

    await page.getByRole("link", { name: "Voir le classement" }).click();
    await expect(page.getByText("100", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("joué 1 fois")).toBeVisible();

    // Played, the quiz is locked: only a copy can be changed.
    await page.goto(`/jeux/quiz/${quizId}/modifier`);
    await expect(page.getByText("D'autres membres ont déjà joué").or(page.getByRole("button", { name: "Enregistrer le titre" }))).toBeVisible();
  } finally {
    const ids = (await db.query("select id from quiz where title = $1", [title])).rows.map((r) => r.id as string);
    for (const id of ids) {
      await db.query("delete from activity where subject_ref = $1", [`quiz:${id}`]);
      await db.query("delete from quiz where id = $1", [id]);
    }
    await db.end();
  }
});
