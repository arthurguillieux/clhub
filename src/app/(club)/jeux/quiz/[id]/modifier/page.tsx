import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle, SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { LinkButton } from "@/core/ui/components/Button";
import { getQuiz, isLocked } from "@/modules/quiz/data";
import { KIND_LABELS } from "@/modules/quiz/domain/questions";
import { duplicateAction } from "../../actions";
import { DeleteQuestion, InfoForm, MoveButtons, PublishBar } from "./Controls";
import { NewQuestionForm, QuestionForm } from "./QuestionForm";

export const metadata: Metadata = { title: "Modifier le quiz" };

export default async function EditQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz || quiz.kind === "mix") notFound();
  if (quiz.authorId !== session.member.id && !(await isAdminModeActive())) notFound();
  const locked = await isLocked(id, quiz.authorId);

  return (
    <Container size="sm">
      <Link href={quiz.status === "published" ? `/jeux/quiz/${id}` : "/jeux/quiz"} className="text-sm font-medium text-muted hover:text-ink">
        ← {quiz.status === "published" ? "Le quiz" : "Quiz et buzzer"}
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">{quiz.title}</PageTitle>
      </div>
      <p className="mt-1 text-xs text-muted">{quiz.status === "published" ? "Publié" : "Brouillon : toi seul le vois"}</p>

      {locked ? (
        <Card className="mt-6 p-5">
          <p className="text-sm text-ink [text-align:justify]">D&apos;autres membres ont déjà joué à ce quiz : on ne change plus ses questions, pour que les scores restent comparables. Tu peux en faire une copie, à modifier comme tu veux.</p>
          <form action={duplicateAction.bind(null, id)} className="mt-3">
            <button type="submit" className="min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink">
              Faire ma version
            </button>
          </form>
        </Card>
      ) : (
        <>
          <section className="mt-6">
            <InfoForm quizId={id} title={quiz.title} description={quiz.description} />
          </section>

          <section className="mt-8">
            <SectionTitle>Les questions ({quiz.questions.length})</SectionTitle>
            <div className="mt-3 flex flex-col gap-3">
              {quiz.questions.map((q, i) => (
                <Card key={q.id} className="p-4">
                  <details>
                    <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 text-sm font-semibold text-ink">
                        {i + 1}. {q.prompt}
                        <span className="block text-xs font-normal text-muted">
                          {KIND_LABELS[q.config.kind].name} · {q.points} pts{q.timeLimit ? ` · ${q.timeLimit} s` : ""}
                          {q.mediaKind === "image" ? " · image" : q.mediaKind === "audio" ? " · audio" : ""}
                        </span>
                      </span>
                    </summary>
                    <div className="mt-4 flex flex-col gap-4 border-t border-line pt-4">
                      <QuestionForm quizId={id} question={q} />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <MoveButtons quizId={id} questionId={q.id} first={i === 0} last={i === quiz.questions.length - 1} />
                        <DeleteQuestion quizId={id} questionId={q.id} />
                      </div>
                    </div>
                  </details>
                </Card>
              ))}
            </div>
          </section>

          <section className="mt-8">
            <SectionTitle>Ajouter une question</SectionTitle>
            <Card className="mt-3 p-4">
              <NewQuestionForm quizId={id} />
            </Card>
          </section>
        </>
      )}

      <section className="mt-8 flex flex-col gap-4">
        {quiz.questions.length > 0 && (
          <div>
            <LinkButton href={`/jeux/quiz/${id}/tester`} variant="ghost">
              Tester mon quiz
            </LinkButton>
            <p className="mt-1.5 text-xs text-muted">Tu y joues comme les autres le verront, sans score ni classement.</p>
          </div>
        )}
        <PublishBar quizId={id} published={quiz.status === "published"} locked={locked} />
        {quiz.status === "published" && (
          <LinkButton href={`/jeux/quiz/${id}`} variant="ghost">
            Voir le quiz
          </LinkButton>
        )}
      </section>
    </Container>
  );
}
