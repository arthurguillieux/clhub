"use client";

import { useEffect, useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input } from "@/core/ui/components/Field";
import { PLAYER_COLORS, playerColorByKey } from "@/core/ui/playerColors";
import { EMPTY_SCORES, SCORE_MAX_PLAYERS, SCORE_STEPS, addPlayer, clearScores, nextRound, readScores, removePlayer, setScore, stepScore, totalOf, undoRound, type ScoreState } from "@/modules/jeux/domain/scores";
import { SaveSheet, type BookGame } from "./SaveSheet";

const STORAGE_KEY = "clhub:jeux:points";

function nextColorKey(used: string[]): string {
  return (PLAYER_COLORS.find((c) => !used.includes(c.key)) ?? PLAYER_COLORS[used.length % PLAYER_COLORS.length]!).key;
}

/** The score is also a field: tap it, type the number (a minus sign works), Enter or a tap elsewhere to leave. */
function ScoreField({ name, value, onValue, className }: { name: string; value: number; onValue: (n: number) => void; className: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="number"
      inputMode="decimal"
      step={1}
      aria-label={`Score de ${name}`}
      value={draft ?? String(value)}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        setDraft(e.target.value);
        const n = Number.parseInt(e.target.value, 10);
        if (!Number.isNaN(n)) onValue(n);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={`${className} [appearance:textfield] bg-transparent text-center font-display font-extrabold tabular-nums text-ink focus:rounded-xl focus:bg-surface focus:outline-2 focus:outline-primary [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
    />
  );
}

const chip = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? "border-primary bg-primary/15 text-ink" : "border-line text-muted hover:text-ink"}`;

/**
 * The scores: the players and what each scored in the round being played, and under them two buttons. « Nouvelle manche » writes the
 * scores down in a small table and starts them again from zero; « Enregistrer » puts the totals in the club's score book.
 */
export function PointCounter({ games, suggestions }: { games: BookGame[]; suggestions: string[] }) {
  const [state, setState] = useState<ScoreState>(EMPTY_SCORES);
  const [hydrated, setHydrated] = useState(false);
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);

  useEffect(() => {
    // Reading localStorage only after mount (never during the lazy useState
    // initializer) is deliberate: the initializer runs during SSR too, where
    // there's no localStorage, so seeding state from it there would render
    // different markup server- vs client-side and trigger a hydration
    // mismatch. This is exactly the "synchronize with an external system"
    // case effects are for.
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
      if (raw) setState(readScores(JSON.parse(raw)));
    } catch {
      // Corrupt or blocked storage — just start from an empty scoreboard.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the counter still works, it just is not kept.
    }
  }, [state, hydrated]);

  const { players, rounds, step } = state;
  const resetScores = () => setState(clearScores);
  const rename = (id: string, name: string) => setState((s) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, name } : p)) }));
  const setColor = (id: string, colorKey: string) => {
    setState((s) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, colorKey } : p)) }));
    setColorPickerFor(null);
  };
  const stepLabel = (verb: string) => (step === 1 ? `${verb} un point` : `${verb} ${step} points`);
  const anyPoints = players.some((p) => p.score !== 0);
  // From three players on, each one is a single line: five fit on a phone without scrolling.
  const compact = players.length >= 3;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        {players.length > 0 ? (
          <div className="flex items-center gap-1.5">
            <span className="text-sm text-muted">Pas</span>
            <div role="group" aria-label="Valeur d'un tap" className="flex gap-1.5">
              {SCORE_STEPS.map((s) => (
                <button key={s} type="button" aria-pressed={step === s} onClick={() => setState((v) => ({ ...v, step: s }))} className={`${chip(step === s)} min-w-11 px-2.5`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Ajoute des joueurs pour commencer.</p>
        )}
        <Button type="button" variant="accent" onClick={() => setState((s) => addPlayer(s, crypto.randomUUID(), nextColorKey(s.players.map((p) => p.colorKey))))} disabled={players.length >= SCORE_MAX_PLAYERS}>
          + Joueur
        </Button>
      </div>

      <div className={`flex flex-col ${compact ? "gap-1" : "gap-3"}`}>
        {players.map((player) => {
          const color = playerColorByKey(player.colorKey);
          const picker = colorPickerFor === player.id && (
            <div className="flex flex-wrap gap-2 pl-1">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  aria-label={`Couleur ${c.label}`}
                  aria-pressed={c.key === player.colorKey}
                  onClick={() => setColor(player.id, c.key)}
                  className={`h-9 w-9 rounded-full ${c.bg} transition-transform ${c.key === player.colorKey ? "scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface-raised" : "opacity-50 hover:scale-105 hover:opacity-100"}`}
                />
              ))}
            </div>
          );
          if (compact) {
            return (
              <div key={player.id} className="flex flex-col gap-2">
                <div className={`flex items-center gap-1 rounded-2xl border-2 py-1 pl-1 pr-0.5 ${color.border} ${color.soft}`}>
                  <button type="button" onClick={() => setColorPickerFor((prev) => (prev === player.id ? null : player.id))} aria-label="Changer de couleur" aria-expanded={colorPickerFor === player.id} title="Changer de couleur" className="grid h-10 w-9 shrink-0 place-items-center">
                    <span className={`h-5 w-5 rounded-full ${color.bg} ring-1 ring-inset ring-black/10`} />
                  </button>
                  <Input aria-label="Nom du joueur" value={player.name} onChange={(e) => rename(player.id, e.target.value)} className="min-w-0 flex-1 !border-0 !bg-transparent px-1 py-0 font-semibold" />
                  <button type="button" onClick={() => setState((s) => stepScore(s, player.id, -1))} aria-label={stepLabel("Retirer")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-xl font-bold text-ink hover:bg-surface-raised">
                    −
                  </button>
                  <div className="w-20 shrink-0 text-center leading-none">
                    <ScoreField name={player.name} value={player.score} onValue={(n) => setState((s) => setScore(s, player.id, n))} className="w-full text-3xl leading-none" />
                    {rounds.length > 0 && <span className="mt-0.5 block text-[10px] text-muted">total {totalOf(state, player.id)}</span>}
                  </div>
                  <button type="button" onClick={() => setState((s) => stepScore(s, player.id, 1))} aria-label={stepLabel("Ajouter")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-xl font-bold text-ink hover:bg-surface-raised">
                    +
                  </button>
                  <button type="button" onClick={() => setState((s) => removePlayer(s, player.id))} aria-label={`Retirer ${player.name}`} className="grid h-11 w-8 shrink-0 place-items-center text-sm text-muted hover:text-ink">
                    ✕
                  </button>
                </div>
                {picker}
              </div>
            );
          }
          return (
            <Card key={player.id} className={`flex flex-col gap-3 border-2 p-4 ${color.border}`}>
              <div className="flex items-center gap-2">
                <div className={`flex flex-1 items-center gap-2 rounded-full border px-3 py-1 transition-colors ${color.border} ${color.soft}`}>
                  <button
                    type="button"
                    onClick={() => setColorPickerFor((prev) => (prev === player.id ? null : player.id))}
                    aria-label="Changer de couleur"
                    aria-expanded={colorPickerFor === player.id}
                    title="Changer de couleur"
                    className={`h-5 w-5 shrink-0 rounded-full ${color.bg} ring-1 ring-inset ring-black/10 transition-transform hover:scale-110 hover:ring-2 hover:ring-ink/40`}
                  />
                  <Input aria-label="Nom du joueur" value={player.name} onChange={(e) => rename(player.id, e.target.value)} className="flex-1 !border-0 !bg-transparent px-0 py-0 font-semibold" />
                </div>
                <button type="button" onClick={() => setState((s) => removePlayer(s, player.id))} aria-label={`Retirer ${player.name}`} className="grid h-11 w-11 place-items-center text-sm text-muted hover:text-ink">
                  ✕
                </button>
              </div>

              {picker}

              <div className="flex items-center justify-center gap-5">
                <button type="button" onClick={() => setState((s) => stepScore(s, player.id, -1))} aria-label={stepLabel("Retirer")} className="glow-box-primary flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-2xl font-bold text-ink hover:bg-surface-raised">
                  −
                </button>
                <ScoreField name={player.name} value={player.score} onValue={(n) => setState((s) => setScore(s, player.id, n))} className="w-32 text-5xl" />
                <button type="button" onClick={() => setState((s) => stepScore(s, player.id, 1))} aria-label={stepLabel("Ajouter")} className="glow-box-primary flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-2xl font-bold text-ink hover:bg-surface-raised">
                  +
                </button>
              </div>
              {rounds.length > 0 && <p className="-mt-1 text-center text-xs text-muted">Total avec les manches d’avant : {totalOf(state, player.id)}</p>}
            </Card>
          );
        })}
      </div>

      {players.length > 0 && (
        <div className="sticky bottom-24 z-10 md:bottom-2 flex flex-wrap items-center gap-2 rounded-2xl bg-surface/90 p-1.5 shadow-lg backdrop-blur">
          <Button type="button" variant="accent" disabled={!anyPoints} onClick={() => setState(nextRound)}>
            Nouvelle manche
          </Button>
          <SaveSheet
            label={rounds.length > 0 ? "📒 Enregistrer les scores" : "📒 Enregistrer le score"}
            players={players.map((p) => ({ name: p.name, colorKey: p.colorKey, score: totalOf(state, p.id) }))}
            games={games}
            suggestions={suggestions}
            onSaved={resetScores}
          />
        </div>
      )}

      {rounds.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink">Les manches</p>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full border-collapse text-center tabular-nums">
              <thead>
                <tr>
                  <th className="w-20 p-2" />
                  {players.map((p) => (
                    <th key={p.id} scope="col" className="p-2 text-sm font-semibold text-ink">
                      <span className={`block rounded-full border px-2 py-0.5 ${playerColorByKey(p.colorKey).border} ${playerColorByKey(p.colorKey).soft}`}>{p.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rounds.map((r, j) => (
                  <tr key={j}>
                    <th scope="row" className="p-2 text-left text-xs font-semibold text-muted">
                      Manche {j + 1}
                    </th>
                    {players.map((p) => (
                      <td key={p.id} aria-label={`Manche ${j + 1}, ${p.name}`} className="p-2 text-lg font-bold text-ink">
                        {r[p.id] ?? 0}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-line">
                  <th scope="row" className="p-2 text-left text-xs font-semibold text-muted">
                    Total
                  </th>
                  {players.map((p) => (
                    <td key={p.id} aria-label={`Total de ${p.name}`} className="p-2 font-display text-2xl font-extrabold text-ink">
                      {totalOf(state, p.id)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost" onClick={() => setState(undoRound)}>
              Reprendre la dernière manche
            </Button>
            <Button type="button" variant="ghost" onClick={resetScores}>
              Tout remettre à zéro
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
