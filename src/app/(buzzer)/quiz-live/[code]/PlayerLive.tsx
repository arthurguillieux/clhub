"use client";

import { useEffect, useState } from "react";
import { AVATARS, avatarById } from "@/modules/jeux/domain/avatars";
import type { Answer } from "@/modules/quiz/domain/questions";
import { Question } from "@/app/(club)/jeux/quiz/Question";
import { AnimalAvatar } from "../../buzzer/AnimalAvatar";
import { useCountdown, useLivePoll } from "../useLivePoll";

interface Me {
  token: string;
  playerId: string;
}

const storageKey = (code: string) => `clhub:quizlive:${code}`;

export function PlayerLive({ code }: { code: string }) {
  const [hydrated, setHydrated] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  /** The question (index) I already sent an answer to. */
  const [sentFor, setSentFor] = useState<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(code));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the browser's storage after mount
      if (raw) setMe(JSON.parse(raw) as Me);
    } catch {
      // Blocked storage: the player just joins again.
    }
    setHydrated(true);
  }, [code]);

  const forget = () => {
    try {
      window.localStorage.removeItem(storageKey(code));
    } catch {
      // nothing to clean up
    }
    setMe(null);
  };

  const { view, gone } = useLivePoll(code, me?.token ?? null, hydrated, forget);
  const left = useCountdown(view?.deadline ?? null, view?.serverNow);

  const mine = view && me ? view.players.find((p) => p.id === me.playerId) : undefined;
  const taken = new Set(view?.players.filter((p) => p.id !== mine?.id).map((p) => p.avatarId));
  const firstFree = AVATARS.find((a) => !taken.has(a.id))?.id ?? AVATARS[0]!.id;
  const selected = pick && !taken.has(pick) ? pick : firstFree;

  async function join() {
    const trimmed = name.trim();
    if (!trimmed) return setError("Écris ton nom");
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/quiz-live/${code}/join`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed, avatar: selected, token: me?.token ?? null }) });
      const body = (await r.json()) as { token?: string; playerId?: string; error?: string };
      if (!r.ok || !body.token || !body.playerId) return setError(body.error ?? "Erreur");
      const next = { token: body.token, playerId: body.playerId };
      try {
        window.localStorage.setItem(storageKey(code), JSON.stringify(next));
      } catch {
        // fine
      }
      setMe(next);
    } catch {
      setError("Pas de connexion… réessaie");
    } finally {
      setBusy(false);
    }
  }

  async function send(answer: Answer | null) {
    if (!me || !view) return;
    const index = view.index;
    setSentFor(index);
    try {
      await fetch(`/api/quiz-live/${code}/answer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: me.token, answer: answer ?? "" }) });
    } catch {
      setSentFor(null);
    }
  }

  const shell = "flex min-h-dvh flex-col bg-ground p-5 text-ink";
  if (!hydrated) return <main className={shell} />;
  if (gone) {
    return (
      <main className={`${shell} items-center justify-center text-center`}>
        <h1 className="font-display text-2xl font-extrabold">La partie est terminée</h1>
        <p className="mt-2 text-muted">Merci d&apos;avoir joué !</p>
      </main>
    );
  }

  if (!me || (view && !mine)) {
    return (
      <main className={shell}>
        <h1 className="font-display text-2xl font-extrabold">Quiz en soirée</h1>
        <p className="mt-1 text-sm text-muted">{view?.title ?? "Rejoins la partie"}</p>
        {view && view.phase !== "lobby" && !mine && <p className="mt-4 text-sm text-amber-400">La partie a déjà commencé : tu pourras jouer à la prochaine.</p>}
        <label className="mt-6 text-sm font-semibold" htmlFor="name">
          Ton nom
        </label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="off" className="mt-1 min-h-12 rounded-md border border-line bg-surface-raised px-3 text-base" />
        <p className="mt-5 text-sm font-semibold">Ton animal</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {AVATARS.map((a) => {
            const off = taken.has(a.id);
            return (
              <button key={a.id} type="button" disabled={off} onClick={() => setPick(a.id)} aria-label={a.name} aria-pressed={selected === a.id} className={`rounded-xl border-2 p-2 ${selected === a.id ? "border-primary" : "border-transparent"} ${off ? "opacity-25" : ""}`}>
                <AnimalAvatar id={a.id} className="mx-auto h-14 w-14" />
              </button>
            );
          })}
        </div>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        <button type="button" disabled={busy || !name.trim() || (view !== null && view.phase !== "lobby" && !mine)} onClick={join} className="glow-box-primary mt-6 min-h-12 rounded-xl bg-primary px-5 font-bold text-primary-ink disabled:opacity-50">
          Je joue
        </button>
      </main>
    );
  }

  const avatar = avatarById(mine!.avatarId);
  const header = (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 font-semibold">
        <AnimalAvatar id={mine!.avatarId} className="h-9 w-9" />
        <span style={{ color: avatar?.color }}>{mine!.name}</span>
      </span>
      <span className="font-display text-xl font-extrabold tabular-nums">{mine!.score}</span>
    </div>
  );

  if (!view || view.phase === "lobby") {
    return (
      <main className={shell}>
        {header}
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="font-display text-2xl font-extrabold">Tu es dans la partie !</p>
          <p className="mt-2 text-muted">Regarde l&apos;écran : l&apos;animateur lance le quiz quand tout le monde est là.</p>
          <p className="mt-4 text-sm text-muted">{view?.players.length ?? 1} joueur{(view?.players.length ?? 1) > 1 ? "s" : ""} connecté{(view?.players.length ?? 1) > 1 ? "s" : ""}</p>
        </div>
      </main>
    );
  }

  if (view.phase === "final") {
    return (
      <main className={shell}>
        {header}
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-sm text-muted">Terminé !</p>
          <p className="mt-2 font-display text-5xl font-extrabold text-primary">{view.me?.rank === 1 ? "🥇 1er" : view.me ? `${view.me.rank}e` : ""}</p>
          <p className="mt-3 text-lg">{mine!.score} points</p>
        </div>
      </main>
    );
  }

  const answered = sentFor === view.index || !!mine!.answered;
  if (view.phase === "reveal") {
    const gain = mine!.gain;
    return (
      <main className={shell}>
        {header}
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className={`font-display text-3xl font-extrabold ${gain?.correct ? "text-green-400" : gain?.points ? "text-amber-400" : "text-red-400"}`}>{gain?.correct ? "Bravo !" : gain?.points ? "Presque !" : answered ? "Raté" : "Pas de réponse"}</p>
          <p className="mt-2 text-lg tabular-nums">+{gain?.points ?? 0} points</p>
          {!gain?.correct && view.expected && <p className="mt-3 text-sm text-muted">Réponse : {view.expected}</p>}
          <p className="mt-6 text-sm text-muted">Tu es {view.me?.rank}
            {view.me?.rank === 1 ? "er" : "e"} — regarde l&apos;écran.</p>
        </div>
      </main>
    );
  }

  // A question is open.
  const q = view.question!;
  return (
    <main className={shell}>
      {header}
      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>
          Question {view.index + 1} sur {view.total}
        </span>
        {left !== null && <span className="font-mono text-lg tabular-nums text-ink">{left} s</span>}
      </div>
      {answered ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="font-display text-2xl font-extrabold">Réponse envoyée</p>
          <p className="mt-2 text-muted">On attend les autres…</p>
        </div>
      ) : (
        <Question key={`${view.index}`} q={{ ...q, timeLimit: null }} result={null} busy={false} onSubmit={send} />
      )}
    </main>
  );
}
