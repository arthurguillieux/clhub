import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle, SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { LinkButton } from "@/core/ui/components/Button";
import { canSee, getQuiz, playCount, ranking } from "@/modules/quiz/data";
import { duplicateAction } from "../actions";

export const metadata: Metadata = { title: "Quiz" };

const MEDALS = ["🥇", "🥈", "🥉"];
const seconds = (ms: number) => `${Math.round(ms / 100) / 10} s`;

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz || !canSee(quiz, session.member.id)) notFound();
  const me = session.member.id;
  const board = await ranking(id);
  const played = await playCount(id);
  const mine = board.find((r) => r.memberId === me);
  const total = quiz.questions.reduce((s, q) => s + q.points, 0);

  return (
    <Container size="sm">
      <Link href="/jeux/quiz" className="text-sm font-medium text-muted hover:text-ink">
        ← Quiz et buzzer
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">{quiz.title}</PageTitle>
      </div>
      <p className="mt-1 text-xs text-muted">
        par {quiz.authorName} · {quiz.questions.length} question{quiz.questions.length > 1 ? "s" : ""} · {total} points · joué {played} fois
      </p>
      {quiz.description && <p className="mt-3 text-sm text-ink [text-align:justify]">{quiz.description}</p>}

      <div className="mt-5 flex flex-wrap gap-3">
        {quiz.status === "published" && quiz.questions.length > 0 && (
          <LinkButton href={`/jeux/quiz/${id}/jouer`} variant="accent">
            {mine ? "Rejouer pour le plaisir" : "Jouer"}
          </LinkButton>
        )}
        {quiz.authorId === me && (
          <LinkButton href={`/jeux/quiz/${id}/modifier`} variant="ghost">
            Modifier mon quiz
          </LinkButton>
        )}
        {quiz.authorId !== me && (
          <form action={duplicateAction.bind(null, id)}>
            <button type="submit" className="min-h-11 rounded-md border border-line px-4 text-sm font-semibold text-ink hover:bg-surface">
              Faire ma version
            </button>
          </form>
        )}
      </div>
      {mine && <p className="mt-3 text-xs text-muted">Seule ta première partie compte au classement ; les suivantes sont pour s&apos;entraîner.</p>}

      <section className="mt-8">
        <SectionTitle>Le classement</SectionTitle>
        {board.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Personne n&apos;a encore terminé ce quiz : à toi de poser le premier score.</p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-3 items-end gap-2 text-center">
              {[1, 0, 2].map((i) => {
                const r = board[i];
                if (!r) return <div key={i} />;
                return (
                  <Card key={r.memberId} className={`p-3 ${i === 0 ? "pb-8" : i === 1 ? "pb-5" : "pb-3"} ${r.memberId === me ? "ring-2 ring-primary" : ""}`}>
                    <div className="text-2xl" aria-hidden>
                      {MEDALS[i]}
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-ink">{r.name}</p>
                    <p className="font-display text-lg font-extrabold text-primary">{r.score}</p>
                  </Card>
                );
              })}
            </div>
            <Card className="mt-4 divide-y divide-line">
              {board.map((r, i) => (
                <div key={r.memberId} className={`flex items-center justify-between gap-3 p-3 text-sm ${r.memberId === me ? "bg-surface-raised" : ""}`}>
                  <span className="min-w-0 truncate text-ink">
                    <span className="mr-2 inline-block w-6 text-muted">{i + 1}.</span>
                    {r.name}
                    {r.memberId === me ? " (toi)" : ""}
                  </span>
                  <span className="shrink-0 tabular-nums text-ink">
                    <b>{r.score}</b>/{r.maxScore} <span className="text-xs text-muted">· {seconds(r.totalMs)}</span>
                  </span>
                </div>
              ))}
            </Card>
          </>
        )}
      </section>
    </Container>
  );
}
