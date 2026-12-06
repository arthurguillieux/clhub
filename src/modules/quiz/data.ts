import { and, asc, desc, eq, inArray, isNotNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, quiz, quizAnswer, quizPlay, quizQuestion, quizSoiree, user } from "@/core/db/schema";
import { forPlayer, mark, type Marked, type MediaKind, type PlayerQuestion, type QuestionConfig, type QuestionDraft, type StoredQuestion } from "./domain/questions";

export interface QuizSummary {
  id: string;
  title: string;
  description: string | null;
  status: string;
  authorId: string | null;
  authorName: string;
  questions: number;
  /** Finished goes, by anyone. */
  played: number;
  /** The viewer's first finished go, or null. */
  mine: { score: number; maxScore: number } | null;
  createdAt: Date;
}

const toStored = (r: typeof quizQuestion.$inferSelect): StoredQuestion => ({
  id: r.id,
  prompt: r.prompt,
  points: r.points,
  timeLimit: r.timeLimit,
  config: r.config as QuestionConfig,
  mediaKind: r.mediaKind as MediaKind,
  mediaPath: r.mediaPath,
});

const nameOf = async (memberId: string | null) => {
  if (!memberId) return "Un ancien membre";
  return (await db.select({ name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.id, memberId)).limit(1))[0]?.name ?? "Un ancien membre";
};

export async function createQuiz(authorId: string, title: string, description: string | null): Promise<string> {
  const [row] = await db.insert(quiz).values({ authorId, title, description }).returning({ id: quiz.id });
  if (!row) throw new Error("Failed to create quiz");
  return row.id;
}

export async function getQuiz(id: string) {
  const [q] = await db.select().from(quiz).where(eq(quiz.id, id)).limit(1);
  if (!q) return null;
  const rows = await db.select().from(quizQuestion).where(eq(quizQuestion.quizId, id)).orderBy(asc(quizQuestion.position), asc(quizQuestion.id));
  return { ...q, authorName: await nameOf(q.authorId), questions: rows.map(toStored) };
}

/** Who may see it: a published quiz, anybody; a draft, its author. */
export const canSee = (q: { status: string; kind?: string; authorId: string | null }, memberId: string) => (q.kind === "mix" ? q.authorId === memberId : q.status === "published" || q.authorId === memberId);

export async function listQuizzes(viewerId: string): Promise<QuizSummary[]> {
  const rows = await db
    .select({
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      status: quiz.status,
      authorId: quiz.authorId,
      authorName: user.name,
      createdAt: quiz.createdAt,
      questions: sql<number>`(select count(*)::int from ${quizQuestion} where ${quizQuestion.quizId} = ${quiz.id})`,
      played: sql<number>`(select count(*)::int from ${quizPlay} where ${quizPlay.quizId} = ${quiz.id} and ${quizPlay.finishedAt} is not null)`,
    })
    .from(quiz)
    .leftJoin(member, eq(member.id, quiz.authorId))
    .leftJoin(user, eq(user.id, member.userId))
    .where(and(eq(quiz.kind, "quiz"), or(eq(quiz.status, "published"), eq(quiz.authorId, viewerId))))
    .orderBy(desc(quiz.createdAt));
  const ids = rows.map((r) => r.id);
  const mine = ids.length
    ? await db
        .select({ quizId: quizPlay.quizId, score: quizPlay.score, maxScore: quizPlay.maxScore })
        .from(quizPlay)
        .where(and(inArray(quizPlay.quizId, ids), eq(quizPlay.memberId, viewerId), eq(quizPlay.mode, "solo"), eq(quizPlay.attemptNo, 1), isNotNull(quizPlay.finishedAt)))
    : [];
  const byQuiz = new Map(mine.map((m) => [m.quizId, { score: m.score, maxScore: m.maxScore }]));
  return rows.map((r) => ({ ...r, authorName: r.authorName ?? "Un ancien membre", mine: byQuiz.get(r.id) ?? null }));
}

/** Played by someone other than its author: from then on the questions don't change under the players' feet. */
export async function isLocked(quizId: string, authorId: string | null): Promise<boolean> {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(quizPlay)
    .where(and(eq(quizPlay.quizId, quizId), isNotNull(quizPlay.finishedAt), authorId ? ne(quizPlay.memberId, authorId) : sql`true`));
  return (r?.n ?? 0) > 0;
}

export async function updateQuizInfo(quizId: string, title: string, description: string | null) {
  await db.update(quiz).set({ title, description, updatedAt: new Date() }).where(eq(quiz.id, quizId));
}

export async function setQuizStatus(quizId: string, status: "draft" | "published"): Promise<{ ok: true } | { ok: false; message: string }> {
  if (status === "published") {
    const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(quizQuestion).where(eq(quizQuestion.quizId, quizId));
    if (!r?.n) return { ok: false, message: "Ajoute au moins une question avant de publier." };
  }
  await db.update(quiz).set({ status, updatedAt: new Date() }).where(eq(quiz.id, quizId));
  return { ok: true };
}

export async function deleteQuiz(quizId: string) {
  await db.delete(quiz).where(eq(quiz.id, quizId));
}

export async function saveQuestion(quizId: string, questionId: string | null, draft: QuestionDraft, media: { kind: MediaKind; path: string | null } | "keep"): Promise<string> {
  const mediaSet = media === "keep" ? {} : { mediaKind: media.kind, mediaPath: media.path };
  if (questionId) {
    await db
      .update(quizQuestion)
      .set({ prompt: draft.prompt, kind: draft.config.kind, config: draft.config, points: draft.points, timeLimit: draft.timeLimit, ...mediaSet })
      .where(and(eq(quizQuestion.id, questionId), eq(quizQuestion.quizId, quizId)));
    await db.update(quiz).set({ updatedAt: new Date() }).where(eq(quiz.id, quizId));
    return questionId;
  }
  const [last] = await db.select({ p: sql<number>`coalesce(max(${quizQuestion.position}), -1)::int` }).from(quizQuestion).where(eq(quizQuestion.quizId, quizId));
  const [row] = await db
    .insert(quizQuestion)
    .values({
      quizId,
      position: (last?.p ?? -1) + 1,
      prompt: draft.prompt,
      kind: draft.config.kind,
      config: draft.config,
      points: draft.points,
      timeLimit: draft.timeLimit,
      mediaKind: media === "keep" ? "none" : media.kind,
      mediaPath: media === "keep" ? null : media.path,
    })
    .returning({ id: quizQuestion.id });
  if (!row) throw new Error("Failed to save question");
  await db.update(quiz).set({ updatedAt: new Date() }).where(eq(quiz.id, quizId));
  return row.id;
}

export async function getQuestionRow(quizId: string, questionId: string) {
  return (await db.select().from(quizQuestion).where(and(eq(quizQuestion.id, questionId), eq(quizQuestion.quizId, quizId))).limit(1))[0] ?? null;
}

export async function deleteQuestion(quizId: string, questionId: string) {
  await db.delete(quizQuestion).where(and(eq(quizQuestion.id, questionId), eq(quizQuestion.quizId, quizId)));
  const rest = await db.select({ id: quizQuestion.id }).from(quizQuestion).where(eq(quizQuestion.quizId, quizId)).orderBy(asc(quizQuestion.position));
  for (const [i, r] of rest.entries()) await db.update(quizQuestion).set({ position: i }).where(eq(quizQuestion.id, r.id));
}

export async function moveQuestion(quizId: string, questionId: string, dir: -1 | 1) {
  const rows = await db.select({ id: quizQuestion.id }).from(quizQuestion).where(eq(quizQuestion.quizId, quizId)).orderBy(asc(quizQuestion.position), asc(quizQuestion.id));
  const i = rows.findIndex((r) => r.id === questionId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j]!, rows[i]!];
  for (const [p, r] of rows.entries()) await db.update(quizQuestion).set({ position: p }).where(eq(quizQuestion.id, r.id));
}

/** A copy for me to change, when the original is locked (or simply to start from). */
export async function duplicateQuiz(quizId: string, memberId: string): Promise<string | null> {
  const src = await getQuiz(quizId);
  if (!src) return null;
  const [row] = await db.insert(quiz).values({ authorId: memberId, title: `${src.title} (ma version)`.slice(0, 120), description: src.description }).returning({ id: quiz.id });
  if (!row) return null;
  if (src.questions.length)
    await db.insert(quizQuestion).values(
      src.questions.map((q, position) => ({ quizId: row.id, position, prompt: q.prompt, kind: q.config.kind, config: q.config, points: q.points, timeLimit: q.timeLimit, mediaKind: q.mediaKind, mediaPath: q.mediaPath, sourceQuestionId: q.id })),
    );
  return row.id;
}

export interface PlayView {
  playId: string;
  attemptNo: number;
  total: number;
  /** The questions still to answer, in order. */
  remaining: PlayerQuestion[];
  score: number;
  maxScore: number;
}

/** Starts a solo go, or picks up the one left unfinished (so a refresh never gives a second look). */
export async function startPlay(quizId: string, memberId: string): Promise<PlayView | null> {
  const q = await getQuiz(quizId);
  if (!q || !q.questions.length) return null;
  let [play] = await db
    .select()
    .from(quizPlay)
    .where(and(eq(quizPlay.quizId, quizId), eq(quizPlay.memberId, memberId), eq(quizPlay.mode, "solo"), sql`${quizPlay.finishedAt} is null`))
    .limit(1);
  if (!play) {
    const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(quizPlay).where(and(eq(quizPlay.quizId, quizId), eq(quizPlay.memberId, memberId), eq(quizPlay.mode, "solo")));
    [play] = await db
      .insert(quizPlay)
      .values({ quizId, memberId, mode: "solo", attemptNo: (n?.n ?? 0) + 1, maxScore: q.questions.reduce((s, x) => s + x.points, 0) })
      .returning();
  }
  if (!play) return null;
  const done = await db.select({ questionId: quizAnswer.questionId, points: quizAnswer.points }).from(quizAnswer).where(eq(quizAnswer.playId, play.id));
  const doneIds = new Set(done.map((d) => d.questionId));
  return {
    playId: play.id,
    attemptNo: play.attemptNo,
    total: q.questions.length,
    remaining: q.questions.filter((x) => !doneIds.has(x.id)).map((x) => forPlayer(x, play.id)),
    score: done.reduce((s, d) => s + d.points, 0),
    maxScore: play.maxScore,
  };
}

/** Marks one answer, on the server: the right answers never leave it before this. */
export async function answerQuestion(playId: string, memberId: string, questionId: string, answer: unknown, ms: number): Promise<(Marked & { score: number }) | null> {
  const [play] = await db.select().from(quizPlay).where(and(eq(quizPlay.id, playId), eq(quizPlay.memberId, memberId))).limit(1);
  if (!play || play.finishedAt) return null;
  const row = await getQuestionRow(play.quizId, questionId);
  if (!row) return null;
  const q = toStored(row);
  const [already] = await db.select().from(quizAnswer).where(and(eq(quizAnswer.playId, playId), eq(quizAnswer.questionId, questionId))).limit(1);
  // A second answer to the same question counts for nothing: the first one stands.
  const marked = already ? mark(q, already.answer) : mark(q, answer);
  if (!already) {
    const spent = Math.max(0, Math.min(600000, Math.round(Number(ms) || 0)));
    await db.insert(quizAnswer).values({ playId, questionId, answer: answer ?? null, points: marked.points, correct: marked.correct, ms: spent });
  }
  const [s] = await db.select({ score: sql<number>`coalesce(sum(${quizAnswer.points}), 0)::int` }).from(quizAnswer).where(eq(quizAnswer.playId, playId));
  return { ...marked, points: already ? already.points : marked.points, score: s?.score ?? 0 };
}

export async function finishPlay(playId: string, memberId: string): Promise<{ score: number; maxScore: number; attemptNo: number; first: boolean } | null> {
  const [play] = await db.select().from(quizPlay).where(and(eq(quizPlay.id, playId), eq(quizPlay.memberId, memberId))).limit(1);
  if (!play) return null;
  const [s] = await db
    .select({ score: sql<number>`coalesce(sum(${quizAnswer.points}), 0)::int`, ms: sql<number>`coalesce(sum(${quizAnswer.ms}), 0)::int` })
    .from(quizAnswer)
    .where(eq(quizAnswer.playId, playId));
  const score = s?.score ?? 0;
  if (!play.finishedAt) await db.update(quizPlay).set({ finishedAt: new Date(), score, totalMs: s?.ms ?? 0 }).where(eq(quizPlay.id, playId));
  return { score, maxScore: play.maxScore, attemptNo: play.attemptNo, first: play.attemptNo === 1 };
}

export interface RankRow {
  memberId: string;
  name: string;
  score: number;
  maxScore: number;
  totalMs: number;
}

/** Each member's FIRST solo go, best score first (the quicker one wins a tie). Later goes are for fun. */
export async function ranking(quizId: string): Promise<RankRow[]> {
  const rows = await db
    .select({ memberId: quizPlay.memberId, name: user.name, score: quizPlay.score, maxScore: quizPlay.maxScore, totalMs: quizPlay.totalMs })
    .from(quizPlay)
    .innerJoin(member, eq(member.id, quizPlay.memberId))
    .innerJoin(user, eq(user.id, member.userId))
    .where(and(eq(quizPlay.quizId, quizId), eq(quizPlay.mode, "solo"), eq(quizPlay.attemptNo, 1), isNotNull(quizPlay.finishedAt)))
    .orderBy(desc(quizPlay.score), asc(quizPlay.totalMs));
  return rows;
}

export async function playCount(quizId: string): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(quizPlay).where(and(eq(quizPlay.quizId, quizId), isNotNull(quizPlay.finishedAt)));
  return r?.n ?? 0;
}

/**
 * « Le grand mélange »: N questions drawn at random from the club's published quizzes, leaving out
 * my own quizzes and those I already finished (nothing I've seen, nothing I wrote). Stored as a real
 * quiz of kind « mix » — copies, so a later edit of the source changes nothing — and only mine.
 */
export async function createMix(memberId: string, count: number): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const n = Math.max(3, Math.min(20, Math.round(count) || 10));
  const pool = await db
    .select({ q: quizQuestion })
    .from(quizQuestion)
    .innerJoin(quiz, eq(quiz.id, quizQuestion.quizId))
    .where(
      and(
        eq(quiz.status, "published"),
        eq(quiz.kind, "quiz"),
        or(sql`${quiz.authorId} is null`, ne(quiz.authorId, memberId)),
        sql`${quiz.id} not in (select ${quizPlay.quizId} from ${quizPlay} where ${quizPlay.memberId} = ${memberId} and ${quizPlay.finishedAt} is not null)`,
      ),
    )
    .orderBy(sql`random()`)
    .limit(n);
  if (pool.length < 3) return { ok: false, message: "Il n'y a pas encore assez de nouvelles questions : joue les quiz des autres, ou attends-en de nouveaux." };
  const [row] = await db.insert(quiz).values({ authorId: memberId, title: "Le grand mélange", kind: "mix", status: "published" }).returning({ id: quiz.id });
  if (!row) return { ok: false, message: "Le mélange n'a pas pu être créé." };
  await db.insert(quizQuestion).values(
    pool.map(({ q }, position) => ({ quizId: row.id, position, prompt: q.prompt, kind: q.kind, config: q.config, points: q.points, timeLimit: q.timeLimit, mediaKind: q.mediaKind, mediaPath: q.mediaPath, sourceQuestionId: q.id })),
  );
  return { ok: true, id: row.id };
}

export interface SoireeSummary {
  id: string;
  hostId: string | null;
  playedAt: Date;
  hostName: string;
  results: { name: string; avatarId: string; score: number; totalMs: number }[];
}

/** The soirées this quiz was played at (most recent first): their own standings, apart from the solo ranking. */
export async function listSoirees(quizId: string, limit = 5): Promise<SoireeSummary[]> {
  const rows = await db
    .select({ id: quizSoiree.id, hostId: quizSoiree.hostId, playedAt: quizSoiree.playedAt, hostName: user.name, results: quizSoiree.results })
    .from(quizSoiree)
    .leftJoin(member, eq(member.id, quizSoiree.hostId))
    .leftJoin(user, eq(user.id, member.userId))
    .where(eq(quizSoiree.quizId, quizId))
    .orderBy(desc(quizSoiree.playedAt))
    .limit(limit);
  return rows.map((r) => ({ id: r.id, hostId: r.hostId, playedAt: r.playedAt, hostName: r.hostName ?? "Un ancien membre", results: r.results as SoireeSummary["results"] }));
}

/** A soirée's results (a trial run…): whoever hosted it, the quiz's author, or an admin. */
export async function deleteSoiree(id: string, memberId: string, isAdmin: boolean): Promise<string | null> {
  const [row] = await db.select({ quizId: quizSoiree.quizId, hostId: quizSoiree.hostId, authorId: quiz.authorId }).from(quizSoiree).innerJoin(quiz, eq(quiz.id, quizSoiree.quizId)).where(eq(quizSoiree.id, id)).limit(1);
  if (!row || !(isAdmin || row.hostId === memberId || row.authorId === memberId)) return null;
  await db.delete(quizSoiree).where(eq(quizSoiree.id, id));
  return row.quizId;
}
