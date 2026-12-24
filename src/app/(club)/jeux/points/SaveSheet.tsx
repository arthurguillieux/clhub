"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input } from "@/core/ui/components/Field";
import { saveScoreSheetAction } from "./actions";

export interface BookGame {
  id: string;
  name: string;
  sheets: number;
}

const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD, in the phone's own day

/**
 * « Enregistrer le(s) score(s) »: a small window over the page. The score goes into a game already in the club's book, one of the
 * Prêtothèque's games, or a new one. The names, colours and totals go in as they are, with the day.
 */
export function SaveSheet({ label, disabled, players, games, suggestions, onSaved }: { label: string; disabled?: boolean; players: { name: string; colorKey: string; score: number }[]; games: BookGame[]; suggestions: string[]; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [gameId, setGameId] = useState<string | null>(null);
  const [newGame, setNewGame] = useState("");
  const [playedOn, setPlayedOn] = useState(today);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  const chosenName = gameId ? games.find((g) => g.id === gameId)?.name : newGame.trim();
  const chip = (on: boolean) => `min-h-10 rounded-full border px-3 text-sm font-semibold transition-colors ${on ? "border-primary bg-primary/15 text-ink" : "border-line text-muted hover:text-ink"}`;

  const trigger = (
    <Button type="button" variant="ghost" disabled={disabled} onClick={() => setOpen(true)}>
      {label}
    </Button>
  );
  if (!open) return trigger;

  /** The window: from the bottom on a phone, centred on a larger screen. */
  const frame = (title: string, children: ReactNode) => (
    <>
      {trigger}
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={(e) => e.target === e.currentTarget && !chosenName && !note && setOpen(false)}>
        <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[28px] border-t-4 border-primary bg-surface p-4 pb-8 sm:rounded-[28px]">
          {children}
        </div>
      </div>
    </>
  );

  if (saved) {
    return frame(
      "Partie enregistrée",
      <div className="flex flex-col gap-3">
        <p role="status" className="font-semibold text-ink">
          Partie enregistrée dans {saved.name} ✓
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/jeux/points/carnet/${saved.id}`} className="-my-2 py-2 text-sm font-semibold text-primary hover:underline">
            Voir les parties de {saved.name}
          </Link>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onSaved();
              setSaved(null);
              setOpen(false);
            }}
          >
            Nouvelle partie (scores à zéro)
          </Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Fermer
          </Button>
        </div>
      </div>,
    );
  }

  return frame(
    "Enregistrer la partie",
    <div className="flex flex-col gap-4">
      <p className="font-display text-lg font-bold text-ink">Enregistrer la partie dans…</p>
      <ul aria-label="Les scores à enregistrer" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {players.map((p) => (
          <li key={p.name + p.colorKey}>
            {p.name} <b className="tabular-nums text-ink">{p.score}</b>
          </li>
        ))}
      </ul>
      {games.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Les jeux du carnet</p>
          <div className="flex flex-wrap gap-2">
            {games.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={gameId === g.id}
                className={chip(gameId === g.id)}
                onClick={() => {
                  setGameId(gameId === g.id ? null : g.id);
                  setNewGame("");
                }}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor="score-new-game" className="text-xs font-semibold tracking-wide text-muted uppercase">
          {games.length ? "Ou un autre jeu" : "Le jeu"}
        </label>
        <Input
          id="score-new-game"
          value={newGame}
          onChange={(e) => {
            setNewGame(e.target.value);
            if (e.target.value) setGameId(null);
          }}
          list="score-suggestions"
          maxLength={60}
          placeholder="Catan, Skyjo, Tarot…"
        />
        <datalist id="score-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        {suggestions.length > 0 && <p className="text-xs text-muted">La Prêtothèque en propose quelques-uns en tapant.</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
          Joué le
          <Input type="date" value={playedOn} max={today()} onChange={(e) => setPlayedOn(e.target.value)} className="w-44!" />
        </label>
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs font-semibold tracking-wide text-muted uppercase">
          Un mot (facultatif)
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Chez Marie, extension Marins…" />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={busy || !chosenName || !playedOn}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              const result = await saveScoreSheetAction({ gameId, newGame: gameId ? null : newGame, playedOn, players, note });
              if (!result.ok) setError(result.error);
              else setSaved({ id: result.gameId, name: result.gameName });
            } catch {
              setError("Pas de connexion — réessaie.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Enregistrement…" : chosenName ? `Enregistrer dans ${chosenName}` : "Choisis un jeu"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Annuler
        </Button>
      </div>
    </div>,
  );
}
