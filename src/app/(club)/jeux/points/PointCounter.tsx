"use client";

import { useEffect, useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input } from "@/core/ui/components/Field";
import { PLAYER_COLORS, playerColorByKey } from "@/core/ui/playerColors";
import { EMPTY_SCORES, SCORE_MAX_PLAYERS, SCORE_STEPS, addPlayer, addRound, clearScores, leaders, readScores, removeLastRound, removePlayer, setCell, stepScore, totalOf, type ScoreState } from "@/modules/jeux/domain/scores";
import { SaveSheet, type BookGame } from "./SaveSheet";

const STORAGE_KEY = "clhub:jeux:points";

type View = "cpt" | "man";

function nextColorKey(used: string[]): string {
  return (PLAYER_COLORS.find((c) => !used.includes(c.key)) ?? PLAYER_COLORS[used.length % PLAYER_COLORS.length]!).key;
}

const chip = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? "border-primary bg-primary/15 text-ink" : "border-line text-muted hover:text-ink"}`;

export function PointCounter({ games, suggestions }: { games: BookGame[]; suggestions: string[] }) {
  const [state, setState] = useState<ScoreState>(EMPTY_SCORES);
  const [view, setView] = useState<View>("cpt");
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
  const ahead = leaders(state);
  const resetScores = () => setState(clearScores);
  const rename = (id: string, name: string) => setState((s) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, name } : p)) }));
  const setColor = (id: string, colorKey: string) => {
    setState((s) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, colorKey } : p)) }));
    setColorPickerFor(null);
  };
  const stepLabel = (verb: string) => (step === 1 ? `${verb} un point` : `${verb} ${step} points`);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Vue" className="flex gap-2">
          <button type="button" aria-pressed={view === "cpt"} onClick={() => setView("cpt")} className={chip(view === "cpt")}>
            Compteur
          </button>
          <button type="button" aria-pressed={view === "man"} onClick={() => { setView("man"); if (players.length > 0 && rounds.length === 0) setState(addRound); }} className={chip(view === "man")}>
            Manches
          </button>
        </div>
        <div className="flex items-center gap-2">
          {(players.length > 0 || rounds.length > 0) && (
            <Button type="button" variant="ghost" onClick={resetScores}>
              Remettre les scores à zéro
            </Button>
          )}
          <Button type="button" variant="accent" onClick={() => setState((s) => addPlayer(s, crypto.randomUUID(), nextColorKey(s.players.map((p) => p.colorKey))))} disabled={players.length >= SCORE_MAX_PLAYERS}>
            + Joueur
          </Button>
        </div>
      </div>

      {players.length === 0 && <p className="text-sm text-muted">Ajoute des joueurs pour commencer.</p>}

      {view === "cpt" && players.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">Un + ou un − compte :</span>
          <div role="group" aria-label="Valeur d'un tap" className="flex gap-2">
            {SCORE_STEPS.map((s) => (
              <button key={s} type="button" aria-pressed={step === s} onClick={() => setState((v) => ({ ...v, step: s }))} className={`${chip(step === s)} min-w-11 px-3`}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {view === "cpt" && players.map((player) => {
          const color = playerColorByKey(player.colorKey);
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

              {colorPickerFor === player.id && (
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
              )}

                <div className="flex items-center justify-center gap-5">
                  <button type="button" onClick={() => setState((s) => stepScore(s, player.id, -1))} aria-label={stepLabel("Retirer")} className="glow-box-primary flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-2xl font-bold text-ink hover:bg-surface-raised">
                    −
                  </button>
                  <span aria-label={`Score de ${player.name}`} className="min-w-24 text-center font-display text-5xl font-extrabold tabular-nums text-ink">
                    {totalOf(state, player.id)}
                  </span>
                  <button type="button" onClick={() => setState((s) => stepScore(s, player.id, 1))} aria-label={stepLabel("Ajouter")} className="glow-box-primary flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-2xl font-bold text-ink hover:bg-surface-raised">
                    +
                  </button>
                </div>
              {ahead.includes(player.id) && <p className="-mt-1 text-center text-xs font-bold uppercase tracking-widest text-primary">En tête</p>}
            </Card>
          );
        })}
      </div>

      {view === "man" && players.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">Une ligne par manche : écris les points de chaque joueur, le total se fait tout seul. Pour retirer un joueur ou changer sa couleur, c’est dans « Compteur ».</p>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full border-collapse text-center tabular-nums">
              <thead>
                <tr>
                  <th className="w-16 p-2" />
                  {players.map((p) => (
                    <th key={p.id} scope="col" className="min-w-24 p-2">
                      <Input aria-label={`Nom de ${p.name}`} value={p.name} onChange={(e) => rename(p.id, e.target.value)} className={`w-full rounded-full !border px-2 py-1 text-center text-sm font-semibold ${playerColorByKey(p.colorKey).border} ${playerColorByKey(p.colorKey).soft}`} />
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
                      <td key={p.id} className="p-1">
                        <input
                          type="number"
                          aria-label={`Manche ${j + 1}, ${p.name}`}
                          placeholder="0"
                          value={r[p.id] ? r[p.id] : ""}
                          onChange={(e) => setState((s) => setCell(s, j, p.id, Number(e.target.value) || 0))}
                          onFocus={(e) => e.currentTarget.select()}
                          className="min-h-12 w-full min-w-16 rounded-xl border border-line bg-surface text-center text-xl font-bold text-ink placeholder:text-muted/50"
                        />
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
                    <td key={p.id} aria-label={`Total de ${p.name}`} className={`p-2 font-display text-3xl font-extrabold ${ahead.includes(p.id) ? "text-primary" : "text-ink"}`}>
                      {totalOf(state, p.id)}
                      {ahead.includes(p.id) && <span className="block text-[11px] font-bold uppercase tracking-widest">En tête</span>}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="accent" onClick={() => setState(addRound)}>
              + Nouvelle manche
            </Button>
            {rounds.length > 0 && (
              <Button type="button" variant="ghost" onClick={() => setState(removeLastRound)}>
                Retirer la dernière manche
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">Qui gagne ?</span>
            <div role="group" aria-label="Qui gagne" className="flex gap-2">
              <button type="button" aria-pressed={state.win === "hi"} onClick={() => setState((s) => ({ ...s, win: "hi" }))} className={chip(state.win === "hi")}>
                Le plus haut
              </button>
              <button type="button" aria-pressed={state.win === "lo"} onClick={() => setState((s) => ({ ...s, win: "lo" }))} className={chip(state.win === "lo")}>
                Le plus bas
              </button>
            </div>
          </div>
        </div>
      )}

      {players.length > 0 && <SaveSheet players={players.map((p) => ({ name: p.name, colorKey: p.colorKey, score: totalOf(state, p.id) }))} games={games} suggestions={suggestions} onSaved={resetScores} />}
    </div>
  );
}
