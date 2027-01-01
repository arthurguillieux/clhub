"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import type { PlayView } from "@/modules/quiz/data";
import type { Answer, Marked } from "@/modules/quiz/domain/questions";
import { Question } from "../../Question";
import { answerAction, finishAction, testAnswerAction } from "../../actions";

type Result = Marked & { score: number };
type Final = { score: number; maxScore: number; attemptNo: number; first: boolean };

/** One go at a quiz. `test`: its author trying it out, so the score only lives here and is never sent anywhere. */
export function Player({ quizId, title, play, mix, test = false }: { quizId: string; title: string; play: PlayView; mix: boolean; test?: boolean }) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [final, setFinal] = useState<Final | null>(null);
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(0);
  const tested = useRef(0);
  const q = play.remaining[index];
  const done = play.total - play.remaining.length;

  useEffect(() => {
    startedAt.current = Date.now();
  }, [index]);

  // Nothing left (a go resumed after its last answer): close it.
  useEffect(() => {
    if (!test && !q && !final) void finishAction(play.playId).then((f) => f && setFinal(f));
  }, [test, q, final, play.playId]);

  async function submit(answer: Answer | null) {
    if (!q || busy || result) return;
    setBusy(true);
    let r: Result | null;
    if (test) {
      const marked = await testAnswerAction(quizId, q.id, answer);
      if (marked) tested.current += marked.points;
      r = marked && { ...marked, score: tested.current };
    } else r = await answerAction(play.playId, q.id, answer, Date.now() - startedAt.current);
    setBusy(false);
    if (r) setResult(r);
  }

  async function next() {
    setResult(null);
    if (index + 1 >= play.remaining.length) {
      const f = test ? { score: tested.current, maxScore: play.maxScore, attemptNo: 1, first: true } : await finishAction(play.playId);
      if (f) setFinal(f);
      setIndex(index + 1);
    } else setIndex(index + 1);
  }

  function again() {
    tested.current = 0;
    setFinal(null);
    setIndex(0);
  }

  if (final && test) {
    return (
      <div className="text-center">
        <p className="text-sm text-muted">{title}</p>
        <p className="mt-4 font-display text-5xl font-extrabold text-primary">{final.score}</p>
        <p className="text-sm text-muted">sur {final.maxScore} points</p>
        <p className="mt-4 text-sm text-ink">C&apos;était un test : rien n&apos;est enregistré.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/jeux/quiz/${quizId}/modifier`} className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink">
            Revenir à mon quiz
          </Link>
          <Button type="button" variant="ghost" onClick={again}>
            Refaire le test
          </Button>
        </div>
      </div>
    );
  }
  if (final) {
    return (
      <div className="text-center">
        <p className="text-sm text-muted">{title}</p>
        <p className="mt-4 font-display text-5xl font-extrabold text-primary">{final.score}</p>
        <p className="text-sm text-muted">sur {final.maxScore} points</p>
        <p className="mt-4 text-sm text-ink">{mix ? "Un mélange de questions des autres quiz : il ne compte pas au classement." : final.first ? "C'est ta première partie : ce score compte au classement." : "Une partie pour le plaisir : ton score du classement reste celui de ta première partie."}</p>
        <div className="mt-6 flex justify-center">
          <Link href={mix ? "/jeux/quiz" : `/jeux/quiz/${quizId}`} className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink">
            {mix ? "Retour aux quiz" : "Voir le classement"}
          </Link>
        </div>
      </div>
    );
  }
  if (!q) return <p className="text-sm text-muted">Un instant…</p>;

  return (
    <div>
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Question {done + index + 1} sur {play.total}
        </span>
        <span className="tabular-nums">{result ? result.score : play.score} pts</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-raised" aria-hidden>
        <div className="h-full bg-primary" style={{ width: `${((done + index) / play.total) * 100}%` }} />
      </div>

      <Question key={q.id} q={q} result={result} busy={busy} onSubmit={submit} />

      {result && (
        <div className="mt-5" role="status">
          <p className={`text-sm font-semibold ${result.correct ? "text-green-700 dark:text-green-400" : result.points > 0 ? "text-amber-600" : "text-red-600"}`}>
            {result.correct ? `Bravo ! +${result.points} points` : result.points > 0 ? `Presque : +${result.points} points` : "Raté."}
          </p>
          {!result.correct && <p className="mt-1 text-sm text-ink">Réponse : {result.expected}</p>}
          <div className="mt-4">
            <Button type="button" onClick={next}>
              {index + 1 >= play.remaining.length ? "Voir mon score" : "Question suivante"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
