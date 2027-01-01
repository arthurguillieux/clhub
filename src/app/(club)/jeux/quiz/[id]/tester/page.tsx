import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { getQuiz } from "@/modules/quiz/data";
import { forPlayer } from "@/modules/quiz/domain/questions";
import { Player } from "../jouer/Player";

export const metadata: Metadata = { title: "Tester mon quiz" };

/** The author's own look at a quiz, as the others will play it: a draft too, and nothing is written anywhere. */
export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz || quiz.kind === "mix") notFound();
  if (quiz.authorId !== session.member.id && !(await isAdminModeActive())) notFound();
  if (!quiz.questions.length) redirect(`/jeux/quiz/${id}/modifier`);
  const play = {
    playId: "",
    attemptNo: 1,
    total: quiz.questions.length,
    remaining: quiz.questions.map((q) => forPlayer(q, `test|${id}`)),
    score: 0,
    maxScore: quiz.questions.reduce((s, q) => s + q.points, 0),
  };
  return (
    <Container size="sm">
      <Link href={`/jeux/quiz/${id}/modifier`} className="text-sm font-medium text-muted hover:text-ink">
        ← Modifier mon quiz
      </Link>
      <p className="mt-3 mb-5 rounded-md border border-line bg-surface p-3 text-sm text-ink [text-align:justify]">Tu testes ton quiz : les autres verront ces mêmes questions. Ton score n&apos;est pas enregistré et ne compte pas au classement.</p>
      <Player quizId={id} title={quiz.title} play={play} mix={false} test />
    </Container>
  );
}
