/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Quiz: write, publish, play alone, first-attempt ranking, lock once played, duplicate.
 */
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { member, notification, quiz, user } from "@/core/db/schema";
import { answerQuestion, createMix, createQuiz, deleteQuestion, deleteQuiz, duplicateQuiz, finishPlay, getQuiz, isLocked, listQuizzes, moveQuestion, ranking, saveQuestion, setQuizStatus, startPlay } from "./data";
import { parseDraft } from "./domain/questions";

describe("quiz", () => {
  const ids = { users: [] as string[], members: [] as string[], quizzes: [] as string[] };
  let author: string;
  let lea: string;
  let quizId: string;

  async function someone(name: string) {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email: `quiz-${userId}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId }).returning();
    ids.users.push(userId);
    ids.members.push(m!.id);
    return m!.id;
  }
  const draft = (raw: Record<string, unknown>) => {
    const r = parseDraft(raw);
    if (!r.ok) throw new Error(r.message);
    return r.draft;
  };

  beforeAll(async () => {
    author = await someone("Alex Auteur");
    lea = await someone("Léa Joueuse");
    quizId = await createQuiz(author, "Culture générale", null);
    ids.quizzes.push(quizId);
    await saveQuestion(quizId, null, draft({ prompt: "Capitale de la France ?", kind: "text", answers: "Paris" }), { kind: "none", path: null });
    await saveQuestion(quizId, null, draft({ prompt: "La Terre est ronde", kind: "truefalse", answer: "true", points: 50 }), { kind: "none", path: null });
  });

  afterAll(async () => {
    if (ids.quizzes.length) await db.delete(quiz).where(inArray(quiz.id, ids.quizzes));
    // Club-wide notifications (a coup de main) may have reached them meanwhile.
    if (ids.members.length) await db.delete(notification).where(inArray(notification.memberId, ids.members));
    if (ids.members.length) await db.delete(member).where(inArray(member.id, ids.members));
    if (ids.users.length) await db.delete(user).where(inArray(user.id, ids.users));
  });

  it("keeps a draft to its author, and refuses to publish an empty quiz", async () => {
    const empty = await createQuiz(author, "Vide", null);
    ids.quizzes.push(empty);
    expect((await setQuizStatus(empty, "published")).ok).toBe(false);
    expect((await listQuizzes(lea)).some((q) => q.id === quizId)).toBe(false);
    expect((await listQuizzes(author)).some((q) => q.id === quizId)).toBe(true);
    expect((await setQuizStatus(quizId, "published")).ok).toBe(true);
    expect((await listQuizzes(lea)).find((q) => q.id === quizId)?.questions).toBe(2);
  });

  it("orders and renumbers questions", async () => {
    const q = (await getQuiz(quizId))!;
    expect(q.questions.map((x) => x.points)).toEqual([100, 50]);
    await moveQuestion(quizId, q.questions[1]!.id, -1);
    expect((await getQuiz(quizId))!.questions.map((x) => x.points)).toEqual([50, 100]);
  });

  it("plays, marks on the server, resumes, and ranks the first attempt only", async () => {
    const play = (await startPlay(quizId, lea))!;
    expect(play.remaining).toHaveLength(2);
    expect(JSON.stringify(play.remaining)).not.toContain("Paris");
    const first = play.remaining[0]!;
    const r1 = await answerQuestion(play.playId, lea, first.id, true, 1200);
    expect(r1?.correct).toBe(true);
    // a refresh picks the go up where it was
    const again = (await startPlay(quizId, lea))!;
    expect(again.playId).toBe(play.playId);
    expect(again.remaining).toHaveLength(1);
    // answering the same question twice changes nothing
    const dup = await answerQuestion(play.playId, lea, first.id, false, 10);
    expect(dup?.score).toBe(50);
    await answerQuestion(play.playId, lea, again.remaining[0]!.id, "paris ", 2000);
    const done = (await finishPlay(play.playId, lea))!;
    expect(done).toMatchObject({ score: 150, maxScore: 150, first: true });

    // a second go does not replace the ranked one
    const second = (await startPlay(quizId, lea))!;
    expect(second.attemptNo).toBe(2);
    await finishPlay(second.playId, lea);
    const board = await ranking(quizId);
    expect(board).toHaveLength(1);
    expect(board[0]).toMatchObject({ memberId: lea, score: 150 });
    expect((await listQuizzes(lea)).find((q) => q.id === quizId)).toMatchObject({ played: 2, mine: { score: 150, maxScore: 150 } });
  });

  it("draws a grand mélange from other people's unplayed quizzes only", async () => {
    // Léa played Alex's quiz, wrote none: nothing is left for her, and nothing of hers for Alex but Léa's own.
    expect((await createMix(lea, 5)).ok).toBe(false);
    const other = await createQuiz(lea, "Quiz de Léa", null);
    ids.quizzes.push(other);
    for (const p of ["Un", "Deux", "Trois", "Quatre"]) await saveQuestion(other, null, draft({ prompt: `${p} ?`, kind: "text", answers: p }), { kind: "none", path: null });
    await setQuizStatus(other, "published");
    const mix = await createMix(author, 5);
    expect(mix.ok).toBe(true);
    if (!mix.ok) return;
    ids.quizzes.push(mix.id);
    const m = (await getQuiz(mix.id))!;
    // Alex hasn't played Léa's quiz: 4 questions, none of his own (Léa's and none of "Capitale…").
    expect(m.kind).toBe("mix");
    expect(m.questions).toHaveLength(4);
    expect(m.questions.some((q) => q.prompt.startsWith("Capitale"))).toBe(false);
    // a mix never shows in the club's list
    expect((await listQuizzes(author)).some((q) => q.id === mix.id)).toBe(false);
    // Léa has her own quiz only: nothing to mix for her still.
    expect((await createMix(lea, 5)).ok).toBe(false);
  });

  it("locks once played by someone else, and duplicates for editing", async () => {
    expect(await isLocked(quizId, author)).toBe(true);
    const copy = (await duplicateQuiz(quizId, lea))!;
    ids.quizzes.push(copy);
    const c = (await getQuiz(copy))!;
    expect(c.authorId).toBe(lea);
    expect(c.status).toBe("draft");
    expect(c.questions).toHaveLength(2);
    expect(await isLocked(copy, lea)).toBe(false);
    await deleteQuestion(copy, c.questions[0]!.id);
    expect((await getQuiz(copy))!.questions).toHaveLength(1);
    await deleteQuiz(copy);
    expect(await getQuiz(copy)).toBeNull();
    expect((await db.select().from(quiz).where(eq(quiz.id, quizId))).length).toBe(1);
  });
});
