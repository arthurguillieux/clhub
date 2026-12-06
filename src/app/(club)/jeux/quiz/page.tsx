import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle, SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { LinkButton } from "@/core/ui/components/Button";
import { listQuizzes, type QuizSummary } from "@/modules/quiz/data";

export const metadata: Metadata = { title: "Quiz et buzzer" };

function Row({ q, me }: { q: QuizSummary; me: string }) {
  const mine = q.authorId === me;
  return (
    <Link href={q.status === "draft" ? `/jeux/quiz/${q.id}/modifier` : `/jeux/quiz/${q.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 p-4 hover:bg-surface-raised">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{q.title}</span>
        <span className="block text-xs text-muted">
          {mine ? "Ton quiz" : q.authorName} · {q.questions} question{q.questions > 1 ? "s" : ""} · joué {q.played} fois
        </span>
      </span>
      {q.status === "draft" ? (
        <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold text-muted">Brouillon</span>
      ) : q.mine ? (
        <span className="rounded-full bg-green-600/15 px-2.5 py-0.5 text-xs font-semibold text-green-700 dark:text-green-400">
          Ton score : {q.mine.score}/{q.mine.maxScore}
        </span>
      ) : (
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-ink">À jouer</span>
      )}
    </Link>
  );
}

export default async function QuizHubPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;
  const all = await listQuizzes(me);
  const drafts = all.filter((q) => q.status === "draft");
  const published = all.filter((q) => q.status === "published");

  return (
    <Container size="sm">
      <Link href="/jouer" className="text-sm font-medium text-muted hover:text-ink">
        ← Jouer
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">Quiz et buzzer</PageTitle>
      </div>
      <p className="mt-2 text-sm text-muted [text-align:justify]">
        Des quiz écrits par les membres du club : joue seul chez toi, compare-toi aux autres, ou écris les tiens. Pour une soirée avec buzzers sur les téléphones, lance une partie de buzzer.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <LinkButton href="/jeux/quiz/nouveau" variant="accent">
          Écrire un quiz
        </LinkButton>
        <LinkButton href="/jeux/buzzer" variant="ghost">
          Buzzer pour une soirée
        </LinkButton>
      </div>

      {drafts.length > 0 && (
        <section className="mt-8">
          <SectionTitle>Tes brouillons</SectionTitle>
          <Card className="mt-3 divide-y divide-line">
            {drafts.map((q) => (
              <Row key={q.id} q={q} me={me} />
            ))}
          </Card>
        </section>
      )}

      <section className="mt-8">
        <SectionTitle>Les quiz du club</SectionTitle>
        {published.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Aucun quiz publié pour l&apos;instant : écris le premier !</p>
        ) : (
          <Card className="mt-3 divide-y divide-line">
            {published.map((q) => (
              <Row key={q.id} q={q} me={me} />
            ))}
          </Card>
        )}
      </section>
    </Container>
  );
}
