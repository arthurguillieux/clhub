"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { getQuiz } from "@/modules/quiz/data";
import { applyLiveHost, createLiveRoom, endLiveRoom, getLiveRoom, type LiveHostAction, type LiveRoom } from "@/modules/quiz/liveRooms";
import type { LiveView } from "@/modules/quiz/domain/live";

/** Any member can host a published quiz (or one of their own drafts) at a soirée. */
export async function startLiveAction(quizId: string): Promise<void> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const quiz = await getQuiz(quizId);
  if (!quiz || quiz.kind !== "quiz" || !quiz.questions.length || (quiz.status !== "published" && quiz.authorId !== session.member.id)) redirect("/jeux/quiz");
  const room = createLiveRoom({ quizId, title: quiz.title, questions: quiz.questions, hostMemberId: session.member.id, hostName: session.user.name });
  redirect(`/quiz-live/${room.code}/animateur`);
}

async function ownedRoom(code: string): Promise<{ room: LiveRoom } | { error: string }> {
  const session = await getSession();
  if (!session) return { error: "Tu dois être connecté." };
  const room = getLiveRoom(code);
  if (!room) return { error: "Cette partie n'existe plus." };
  if (room.hostMemberId !== session.member.id && !(await isAdminModeActive())) return { error: "Cette partie n'est pas la tienne." };
  return { room };
}

export type LiveHostResult = { ok: true; view: LiveView } | { ok: false; error: string };

export async function liveHostAction(code: string, action: LiveHostAction): Promise<LiveHostResult> {
  const found = await ownedRoom(code);
  if ("error" in found) return { ok: false, error: found.error };
  if (!["start", "reveal", "next", "again"].includes(action)) return { ok: false, error: "Action invalide." };
  return { ok: true, view: applyLiveHost(found.room, action) };
}

export async function endLiveAction(code: string): Promise<void> {
  const found = await ownedRoom(code);
  if ("room" in found) endLiveRoom(found.room);
  redirect("/jeux/quiz");
}
