import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { canSee, getQuiz, startPlay } from "@/modules/quiz/data";
import { Player } from "./Player";

export const metadata: Metadata = { title: "Jouer au quiz" };

export default async function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz || quiz.status !== "published" || !quiz.questions.length || !canSee(quiz, session.member.id)) notFound();
  const play = await startPlay(id, session.member.id);
  if (!play) redirect(`/jeux/quiz/${id}`);
  return (
    <Container size="sm">
      <Player quizId={id} title={quiz.title} play={play} mix={quiz.kind === "mix"} />
    </Container>
  );
}
