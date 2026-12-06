"use client";

import { useState } from "react";
import { avatarById } from "@/modules/jeux/domain/avatars";
import type { LiveView } from "@/modules/quiz/domain/live";
import { AnimalAvatar } from "../../../buzzer/AnimalAvatar";
import { endLiveAction, liveHostAction } from "../../actions";
import { useCountdown, useLivePoll } from "../../useLivePoll";

const MEDALS = ["🥇", "🥈", "🥉"];

function Players({ view, showGain }: { view: LiveView; showGain: boolean }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3">
      {view.players.map((p, i) => (
        <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
          <AnimalAvatar id={p.avatarId} className={`h-12 w-12 ${p.online ? "" : "opacity-40"}`} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg font-bold" style={{ color: avatarById(p.avatarId)?.color }}>
              {view.phase !== "lobby" && i < 3 && view.phase !== "question" ? `${MEDALS[i]} ` : ""}
              {p.name}
            </span>
            <span className="block text-sm text-muted tabular-nums">
              {p.score} pts
              {showGain && p.gain ? <b className={p.gain.correct ? " text-green-400" : p.gain.points ? " text-amber-400" : " text-red-400"}> +{p.gain.points}</b> : null}
            </span>
          </span>
          {view.phase === "question" && <span className={`text-xl ${p.answered ? "text-green-400" : "text-muted"}`}>{p.answered ? "✓" : "…"}</span>}
        </li>
      ))}
    </ul>
  );
}

export function HostLive({ code, initialView, qrSvg, joinUrl }: { code: string; initialView: LiveView; qrSvg: string; joinUrl: string }) {
  const { view: polled } = useLivePoll(code, null, true);
  const [pushed, setPushed] = useState<LiveView | null>(null);
  // Whichever is newer: what a button just returned, or what the poll brought.
  const view = [initialView, polled, pushed].filter((v): v is LiveView => !!v).sort((a, b) => b.version - a.version)[0]!;
  const left = useCountdown(view.deadline, view.serverNow);
  const [busy, setBusy] = useState(false);

  async function act(action: "start" | "reveal" | "next" | "again") {
    setBusy(true);
    const r = await liveHostAction(code, action);
    setBusy(false);
    if (r.ok) setPushed(r.view);
  }

  const btn = "glow-box-primary min-h-12 rounded-xl bg-primary px-6 text-lg font-bold text-primary-ink disabled:opacity-50";
  const q = view.question;
  const answered = view.players.filter((p) => p.answered).length;

  return (
    <main className="flex min-h-dvh flex-col gap-6 bg-ground p-6 text-ink">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">{view.title}</h1>
        <div className="flex items-center gap-3 text-sm text-muted">
          {view.phase !== "lobby" && view.phase !== "final" && (
            <span>
              Question {view.index + 1} sur {view.total}
            </span>
          )}
          <form action={endLiveAction.bind(null, code)}>
            <button type="submit" className="min-h-11 rounded-md border border-line px-3 text-ink">
              Terminer la partie
            </button>
          </form>
        </div>
      </header>

      {view.phase === "lobby" && (
        <section className="grid flex-1 items-start gap-8 md:grid-cols-[18rem_1fr]">
          <div>
            <div className="rounded-2xl bg-white p-3 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <p className="mt-3 break-all text-center text-sm text-muted">{joinUrl}</p>
            <p className="mt-1 text-center font-mono text-3xl font-bold tracking-widest">{code}</p>
          </div>
          <div className="flex flex-col gap-5">
            <p className="text-lg">Scanne le QR code avec ton téléphone, choisis ton nom et ton animal : pas besoin de compte.</p>
            {view.players.length > 0 ? <Players view={view} showGain={false} /> : <p className="text-muted">En attente des premiers joueurs…</p>}
            <div>
              <button type="button" className={btn} disabled={busy || view.players.length === 0} onClick={() => act("start")}>
                Lancer le quiz ({view.players.length} joueur{view.players.length > 1 ? "s" : ""})
              </button>
            </div>
          </div>
        </section>
      )}

      {(view.phase === "question" || view.phase === "reveal") && q && (
        <section className="flex flex-1 flex-col gap-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-3xl font-extrabold leading-tight md:text-5xl">{q.prompt}</h2>
              {view.phase === "question" && left !== null && <span className={`font-mono text-5xl font-bold tabular-nums ${left <= 5 ? "text-red-400" : "text-primary"}`}>{left}</span>}
            </div>
            {q.mediaKind === "image" && q.mediaPath && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={q.mediaPath} alt="" className="max-h-[40vh] w-auto self-start rounded-lg" />
            )}
            {q.mediaKind === "audio" && q.mediaPath && <audio controls autoPlay src={q.mediaPath} className="w-full" />}
            {q.options && (
              <ol className="grid gap-3 md:grid-cols-2">
                {q.options.map((o, i) => (
                  <li key={i} className="rounded-xl border border-line px-4 py-3 text-xl">
                    <b className="mr-2 text-primary">{String.fromCharCode(65 + i)}</b>
                    {o}
                  </li>
                ))}
              </ol>
            )}
            {q.items && <p className="text-xl text-muted">À classer : {q.items.join(" · ")}</p>}
            {q.kind === "truefalse" && <p className="text-xl text-muted">Vrai ou faux ?</p>}
            {q.kind === "estimate" && <p className="text-xl text-muted">Un nombre{q.unit ? ` (en ${q.unit})` : ""}</p>}
            {view.phase === "reveal" && view.expected && <p className="rounded-xl bg-green-500/15 px-4 py-3 text-2xl font-bold text-green-400">Réponse : {view.expected}</p>}
          </div>

          {view.phase === "question" ? (
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-lg text-muted">
                {answered} réponse{answered > 1 ? "s" : ""} sur {view.players.length}
              </span>
              <button type="button" className={btn} disabled={busy} onClick={() => act("reveal")}>
                Voir la réponse
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <Players view={view} showGain />
              <div>
                <button type="button" className={btn} disabled={busy} onClick={() => act("next")}>
                  {view.index + 1 >= view.total ? "Voir le podium" : "Question suivante"}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {view.phase === "final" && (
        <section className="flex flex-1 flex-col gap-6">
          <h2 className="text-center font-display text-4xl font-extrabold">Le podium</h2>
          <div className="mx-auto grid w-full max-w-3xl grid-cols-3 items-end gap-3 text-center">
            {[1, 0, 2].map((i) => {
              const p = view.players[i];
              if (!p) return <div key={i} />;
              return (
                <div key={p.id} className={`rounded-2xl border border-line bg-surface p-4 ${i === 0 ? "pb-12" : i === 1 ? "pb-8" : "pb-4"}`}>
                  <div className="text-4xl" aria-hidden>
                    {MEDALS[i]}
                  </div>
                  <AnimalAvatar id={p.avatarId} className="mx-auto my-2 h-16 w-16" />
                  <p className="truncate text-xl font-bold" style={{ color: avatarById(p.avatarId)?.color }}>
                    {p.name}
                  </p>
                  <p className="font-display text-3xl font-extrabold text-primary tabular-nums">{p.score}</p>
                </div>
              );
            })}
          </div>
          {view.players.length > 3 && (
            <ol className="mx-auto w-full max-w-3xl divide-y divide-line rounded-xl border border-line">
              {view.players.slice(3).map((p, i) => (
                <li key={p.id} className="flex items-center justify-between px-4 py-2 text-lg">
                  <span>
                    {i + 4}. {p.name}
                  </span>
                  <span className="tabular-nums">{p.score}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="flex justify-center gap-4">
            <button type="button" className={btn} disabled={busy} onClick={() => act("again")}>
              Rejouer avec les mêmes joueurs
            </button>
          </div>
          <p className="text-center text-sm text-muted">Les résultats de la soirée sont gardés sur la page du quiz (à part du classement individuel).</p>
        </section>
      )}
    </main>
  );
}
