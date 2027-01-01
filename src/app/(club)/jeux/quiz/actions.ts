"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { logActivity } from "@/core/activity";
import { saveUpload } from "@/core/storage";
import { flash } from "@/core/ui/flash";
import { answerQuestion, createMix, createQuiz, deleteQuestion, deleteQuiz, deleteSoiree, duplicateQuiz, finishPlay, getQuestionRow, getQuiz, isLocked, moveQuestion, saveQuestion, setQuizStatus, updateQuizInfo } from "@/modules/quiz/data";
import { mark, parseDraft, type Marked, type MediaKind } from "@/modules/quiz/domain/questions";

export type QuizState = { status: "idle" } | { status: "error"; message: string } | { status: "saved"; message: string };

const clean = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** The quiz if it exists and the member may change it (its author, or an admin in admin mode). */
async function mine(quizId: string) {
  const session = await getSession();
  if (!session) return null;
  const q = await getQuiz(quizId);
  if (!q) return null;
  if (q.authorId !== session.member.id && !(await isAdminModeActive())) return null;
  return { session, quiz: q };
}

export async function createQuizAction(_prev: QuizState, formData: FormData): Promise<QuizState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Tu dois être connecté." };
  const title = clean(formData.get("title"), 120);
  if (!title) return { status: "error", message: "Donne un titre à ton quiz." };
  const id = await createQuiz(session.member.id, title, clean(formData.get("description"), 400) || null);
  redirect(`/jeux/quiz/${id}/modifier`);
}

export async function updateInfoAction(quizId: string, _prev: QuizState, formData: FormData): Promise<QuizState> {
  const ctx = await mine(quizId);
  if (!ctx) return { status: "error", message: "Ce quiz n'est pas à toi." };
  const title = clean(formData.get("title"), 120);
  if (!title) return { status: "error", message: "Donne un titre à ton quiz." };
  await updateQuizInfo(quizId, title, clean(formData.get("description"), 400) || null);
  revalidatePath(`/jeux/quiz/${quizId}`);
  return { status: "saved", message: "Titre enregistré." };
}

const AUDIO: Record<string, string> = { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm" };

/** A picture or a clip of the form: null when there is none, or the sentence saying why it's refused. */
async function readMedia(formData: FormData): Promise<{ kind: MediaKind; path: string } | null | { error: string }> {
  const file = formData.get("media");
  if (!(file instanceof File) || file.size === 0) return null;
  const buffer = Buffer.from(await file.arrayBuffer());
  if (file.type.startsWith("image/")) {
    try {
      const webp = await sharp(buffer).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      return { kind: "image", path: await saveUpload("quiz", `${randomUUID()}.webp`, webp) };
    } catch {
      return { error: "Cette image n'a pas pu être lue." };
    }
  }
  const ext = AUDIO[file.type];
  if (!ext) return { error: "Choisis une image, ou un extrait audio (mp3, m4a, ogg ou wav)." };
  if (file.size > 6 * 1024 * 1024) return { error: "L'extrait est trop lourd : 6 Mo au plus (environ 30 secondes en mp3)." };
  return { kind: "audio", path: await saveUpload("quiz", `${randomUUID()}.${ext}`, buffer) };
}

export async function saveQuestionAction(quizId: string, questionId: string | null, _prev: QuizState, formData: FormData): Promise<QuizState> {
  const ctx = await mine(quizId);
  if (!ctx) return { status: "error", message: "Ce quiz n'est pas à toi." };
  if (await isLocked(quizId, ctx.quiz.authorId)) return { status: "error", message: "D'autres membres ont déjà joué à ce quiz : fais-en une copie pour le modifier." };
  const parsed = parseDraft({
    prompt: formData.get("prompt"),
    kind: formData.get("kind"),
    points: formData.get("points"),
    timeLimit: formData.get("timeLimit"),
    options: formData.getAll("option"),
    correct: formData.getAll("correct"),
    answer: formData.get("answer"),
    tolerance: formData.get("tolerance"),
    unit: formData.get("unit"),
    answers: formData.get("answers"),
    items: formData.get("items"),
  });
  if (!parsed.ok) return { status: "error", message: parsed.message };

  const media = await readMedia(formData);
  if (media && "error" in media) return { status: "error", message: media.error };
  const removing = formData.get("removeMedia") === "1";
  if (questionId && !(await getQuestionRow(quizId, questionId))) return { status: "error", message: "Cette question n'existe plus." };
  await saveQuestion(quizId, questionId, parsed.draft, media ? media : removing ? { kind: "none", path: null } : "keep");
  revalidatePath(`/jeux/quiz/${quizId}/modifier`);
  if (!questionId) await flash("Question ajoutée");
  return { status: "saved", message: questionId ? "Question enregistrée." : "Question ajoutée." };
}

export async function deleteQuestionAction(quizId: string, questionId: string) {
  const ctx = await mine(quizId);
  if (!ctx || (await isLocked(quizId, ctx.quiz.authorId))) return;
  await deleteQuestion(quizId, questionId);
  revalidatePath(`/jeux/quiz/${quizId}/modifier`);
}

export async function moveQuestionAction(quizId: string, questionId: string, dir: -1 | 1) {
  const ctx = await mine(quizId);
  if (!ctx || (await isLocked(quizId, ctx.quiz.authorId))) return;
  await moveQuestion(quizId, questionId, dir);
  revalidatePath(`/jeux/quiz/${quizId}/modifier`);
}

export async function publishAction(quizId: string): Promise<{ ok: boolean; message: string }> {
  const ctx = await mine(quizId);
  if (!ctx) return { ok: false, message: "Ce quiz n'est pas à toi." };
  const r = await setQuizStatus(quizId, "published");
  if (!r.ok) return { ok: false, message: r.message };
  if (ctx.quiz.status !== "published") {
    await logActivity({ section: "jeux", kind: "quiz.published", actorId: ctx.session.member.id, subjectRef: `quiz:${quizId}`, payload: { title: ctx.quiz.title, quizId } });
  }
  revalidatePath("/jeux/quiz");
  revalidatePath(`/jeux/quiz/${quizId}`);
  await flash("Quiz publié : tout le club peut y jouer");
  return { ok: true, message: "Publié." };
}

export async function unpublishAction(quizId: string) {
  const ctx = await mine(quizId);
  if (!ctx || (await isLocked(quizId, ctx.quiz.authorId))) return;
  await setQuizStatus(quizId, "draft");
  revalidatePath("/jeux/quiz");
  revalidatePath(`/jeux/quiz/${quizId}`);
}

export async function deleteQuizAction(quizId: string) {
  const ctx = await mine(quizId);
  if (!ctx) return;
  await deleteQuiz(quizId);
  revalidatePath("/jeux/quiz");
  await flash("Quiz supprimé");
  redirect("/jeux/quiz");
}

export async function deleteSoireeAction(soireeId: string) {
  const session = await getSession();
  if (!session) return;
  const quizId = await deleteSoiree(soireeId, session.member.id, await isAdminModeActive());
  if (quizId) revalidatePath(`/jeux/quiz/${quizId}`);
}

export async function duplicateAction(quizId: string) {
  const session = await getSession();
  if (!session) return;
  const q = await getQuiz(quizId);
  if (!q || (q.status !== "published" && q.authorId !== session.member.id)) return;
  const id = await duplicateQuiz(quizId, session.member.id);
  if (id) redirect(`/jeux/quiz/${id}/modifier`);
}

export async function answerAction(playId: string, questionId: string, answer: unknown, ms: number) {
  const session = await getSession();
  if (!session) return null;
  return answerQuestion(playId, session.member.id, questionId, answer, ms);
}

/** The author trying a quiz out: the answer is marked as it would be for the others, and nothing is kept. */
export async function testAnswerAction(quizId: string, questionId: string, answer: unknown): Promise<Marked | null> {
  const question = (await mine(quizId))?.quiz.questions.find((q) => q.id === questionId);
  return question ? mark(question, answer) : null;
}

export async function finishAction(playId: string) {
  const session = await getSession();
  if (!session) return null;
  const r = await finishPlay(playId, session.member.id);
  revalidatePath("/jeux/quiz");
  return r;
}

export async function startMixAction(formData: FormData) {
  const session = await getSession();
  if (!session) return;
  const r = await createMix(session.member.id, Number(formData.get("count")));
  if (!r.ok) {
    await flash(r.message);
    redirect("/jeux/quiz");
  }
  redirect(`/jeux/quiz/${r.id}/jouer`);
}
