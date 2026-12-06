"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input } from "@/core/ui/components/Field";
import type { PlayView } from "@/modules/quiz/data";
import type { Answer, Marked, PlayerQuestion } from "@/modules/quiz/domain/questions";
import { answerAction, finishAction } from "../../actions";

type Result = Marked & { score: number };
type Final = { score: number; maxScore: number; attemptNo: number; first: boolean };

export function Player({ quizId, title, play }: { quizId: string; title: string; play: PlayView }) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [final, setFinal] = useState<Final | null>(null);
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(0);
  const q = play.remaining[index];
  const done = play.total - play.remaining.length;

  useEffect(() => {
    startedAt.current = Date.now();
  }, [index]);

  // Nothing left (a go resumed after its last answer): close it.
  useEffect(() => {
    if (!q && !final) void finishAction(play.playId).then((f) => f && setFinal(f));
  }, [q, final, play.playId]);

  async function submit(answer: Answer | null) {
    if (!q || busy || result) return;
    setBusy(true);
    const r = await answerAction(play.playId, q.id, answer, Date.now() - startedAt.current);
    setBusy(false);
    if (r) setResult(r);
  }

  async function next() {
    setResult(null);
    if (index + 1 >= play.remaining.length) {
      const f = await finishAction(play.playId);
      if (f) setFinal(f);
      setIndex(index + 1);
    } else setIndex(index + 1);
  }

  if (final) {
    return (
      <div className="text-center">
        <p className="text-sm text-muted">{title}</p>
        <p className="mt-4 font-display text-5xl font-extrabold text-primary">{final.score}</p>
        <p className="text-sm text-muted">sur {final.maxScore} points</p>
        <p className="mt-4 text-sm text-ink">{final.first ? "C'est ta première partie : ce score compte au classement." : "Une partie pour le plaisir : ton score du classement reste celui de ta première partie."}</p>
        <div className="mt-6 flex justify-center">
          <Link href={`/jeux/quiz/${quizId}`} className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-ink">
            Voir le classement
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
            <Button type="button" variant="accent" onClick={next}>
              {index + 1 >= play.remaining.length ? "Voir mon score" : "Question suivante"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Question({ q, result, busy, onSubmit }: { q: PlayerQuestion; result: Result | null; busy: boolean; onSubmit: (a: Answer | null) => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [text, setText] = useState("");
  const [order, setOrder] = useState<string[]>(q.items ?? []);
  const [left, setLeft] = useState(q.timeLimit);
  const sent = useRef(false);
  const locked = busy || !!result;

  const current = (): Answer | null => {
    switch (q.kind) {
      case "qcm":
        return picked;
      case "estimate":
      case "text":
        return text;
      case "order":
        return order;
      default:
        return null;
    }
  };

  // The clock is soft: it only sends what is there when it runs out.
  useEffect(() => {
    if (left === null || result) return;
    if (left <= 0) {
      if (!sent.current) {
        sent.current = true;
        onSubmit(current());
      }
      return;
    }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, result]);

  const send = (a: Answer | null) => {
    sent.current = true;
    onSubmit(a);
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setOrder(next);
  };

  return (
    <div className="mt-5">
      {left !== null && !result && <p className="mb-2 text-right font-mono text-sm tabular-nums text-muted">{Math.max(0, left)} s</p>}
      <h1 className="font-display text-xl font-bold text-ink">{q.prompt}</h1>
      {q.mediaKind === "image" && q.mediaPath && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.mediaPath} alt="" className="mt-4 max-h-72 w-auto max-w-full rounded-md" />
      )}
      {q.mediaKind === "audio" && q.mediaPath && <audio controls src={q.mediaPath} className="mt-4 w-full" />}

      <div className="mt-5 flex flex-col gap-2">
        {q.kind === "qcm" &&
          q.options!.map((o, i) => {
            const on = picked.includes(i);
            return (
              <button
                key={i}
                type="button"
                disabled={locked}
                onClick={() => (q.multi ? setPicked(on ? picked.filter((x) => x !== i) : [...picked, i]) : send([i]))}
                className={`min-h-12 rounded-md border px-4 py-2 text-left text-sm text-ink ${on ? "border-primary bg-primary/10" : "border-line bg-surface hover:bg-surface-raised"}`}
              >
                {q.multi && <span aria-hidden>{on ? "☑ " : "☐ "}</span>}
                {o}
              </button>
            );
          })}
        {q.kind === "qcm" && q.multi && (
          <div className="mt-2">
            <Button type="button" variant="accent" disabled={locked || picked.length === 0} onClick={() => send(picked)}>
              Valider
            </Button>
          </div>
        )}
        {q.kind === "truefalse" && (
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" variant="ghost" className="min-h-14" disabled={locked} onClick={() => send(true)}>
              Vrai
            </Button>
            <Button type="button" variant="ghost" className="min-h-14" disabled={locked} onClick={() => send(false)}>
              Faux
            </Button>
          </div>
        )}
        {(q.kind === "text" || q.kind === "estimate") && (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) send(text);
            }}
          >
            <Input value={text} onChange={(e) => setText(e.target.value)} disabled={locked} inputMode={q.kind === "estimate" ? "decimal" : "text"} autoComplete="off" placeholder={q.kind === "estimate" ? "Ton estimation" : "Ta réponse"} className="max-w-xs" aria-label="Ta réponse" />
            {q.kind === "estimate" && q.unit && <span className="text-sm text-muted">{q.unit}</span>}
            <Button type="submit" variant="accent" disabled={locked || !text.trim()}>
              Valider
            </Button>
          </form>
        )}
        {q.kind === "order" && (
          <>
            <p className="text-xs text-muted">Mets-les dans le bon ordre avec les flèches.</p>
            {order.map((it, i) => (
              <div key={it} className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-1">
                <span className="w-5 text-sm text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1 text-sm text-ink">{it}</span>
                <button type="button" disabled={locked || i === 0} onClick={() => move(i, -1)} className="min-h-11 min-w-11 text-lg disabled:opacity-30" aria-label={`Monter ${it}`}>
                  ↑
                </button>
                <button type="button" disabled={locked || i === order.length - 1} onClick={() => move(i, 1)} className="min-h-11 min-w-11 text-lg disabled:opacity-30" aria-label={`Descendre ${it}`}>
                  ↓
                </button>
              </div>
            ))}
            <div className="mt-2">
              <Button type="button" variant="accent" disabled={locked} onClick={() => send(order)}>
                Valider cet ordre
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
