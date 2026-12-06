import { test, expect } from "@playwright/test";
import { Client } from "pg";

const E2E_DB_URL = process.env.E2E_DATABASE_URL ?? "postgresql://clhub:clhub@localhost:5432/clhub_e2e";

/** A quiz played live: the host's screen, two phones joining without an account, answers marked on the server, standings kept apart. */
test("a quiz night with two phones", async ({ page, request }) => {
  const stamp = Date.now();
  const title = `Soirée ${stamp}`;
  const db = new Client({ connectionString: E2E_DB_URL });
  await db.connect();
  try {
    const me = (await db.query(`select m.id from member m join "user" u on u.id = m.user_id where u.email like 'e2e-member1%' limit 1`)).rows[0].id as string;
    const quizId = (await db.query("insert into quiz (author_id, title, status) values ($1, $2, 'published') returning id", [me, title])).rows[0].id as string;
    await db.query("insert into quiz_question (quiz_id, position, prompt, kind, config, points) values ($1, 0, 'Capitale de la France ?', 'text', $2, 100), ($1, 1, 'Le ciel est bleu', 'truefalse', $3, 50)", [quizId, JSON.stringify({ kind: "text", answers: ["Paris"] }), JSON.stringify({ kind: "truefalse", answer: true })]);

    await page.goto(`/jeux/quiz/${quizId}`);
    await page.getByRole("button", { name: "Lancer en soirée" }).click();
    await expect(page).toHaveURL(/\/quiz-live\/[A-Z0-9]{6}\/animateur$/);
    const code = page.url().split("/").slice(-2)[0]!;

    const join = async (name: string) => {
      const r = await request.post(`/api/quiz-live/${code}/join`, { data: { name } });
      expect(r.ok()).toBe(true);
      return ((await r.json()) as { token: string }).token;
    };
    const lea = await join("Léa");
    const sam = await join("Sam");
    const answer = async (token: string, a: unknown) => expect((await request.post(`/api/quiz-live/${code}/answer`, { data: { token, answer: a } })).ok()).toBe(true);

    await expect(page.getByRole("button", { name: "Lancer le quiz (2 joueurs)" })).toBeVisible();
    await page.getByRole("button", { name: "Lancer le quiz (2 joueurs)" }).click();
    await expect(page.getByRole("heading", { name: "Capitale de la France ?" })).toBeVisible();

    // The right answer never reaches a phone's view before the reveal.
    const during = await (await request.get(`/api/quiz-live/${code}/poll?v=-1&token=${lea}`)).text();
    expect(during).not.toContain("Paris");

    await answer(lea, "paris");
    await answer(sam, "Lyon");
    await expect(page.getByText("Réponse : Paris")).toBeVisible();
    await page.getByRole("button", { name: "Question suivante" }).click();
    await expect(page.getByRole("heading", { name: "Le ciel est bleu" })).toBeVisible();
    await answer(lea, true);
    await answer(sam, true);
    await expect(page.getByText("Réponse : Vrai")).toBeVisible();
    await page.getByRole("button", { name: "Voir le podium" }).click();
    await expect(page.getByRole("heading", { name: "Le podium" })).toBeVisible();

    // Standings are kept, apart from the solo ranking.
    await expect.poll(async () => (await db.query("select results from quiz_soiree where quiz_id = $1", [quizId])).rows[0]?.results?.map((r: { name: string; score: number }) => `${r.name}:${r.score}`)).toEqual(["Léa:150", "Sam:50"]);
    expect((await db.query("select count(*)::int as n from quiz_play where quiz_id = $1", [quizId])).rows[0].n).toBe(0);
    await page.goto(`/jeux/quiz/${quizId}`);
    await expect(page.getByRole("heading", { name: "Les soirées" })).toBeVisible();
  } finally {
    const ids = (await db.query("select id from quiz where title = $1", [title])).rows.map((r) => r.id as string);
    for (const id of ids) await db.query("delete from quiz where id = $1", [id]);
    await db.end();
  }
});
