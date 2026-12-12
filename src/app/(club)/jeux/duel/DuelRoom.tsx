"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DuelGame } from "@/modules/duel/domain/engine";
import type { Connect4State } from "@/modules/duel/domain/connect4";
import type { MorpionState } from "@/modules/duel/domain/morpion";
import type { NavalView } from "@/modules/duel/domain/naval";
import { Connect4Board } from "./Connect4";
import { NavalBoard } from "./Naval";
import { answerAction, moveAction, removeAction, rematchAction, resignAction, type DuelState } from "./actions";

const GOLD = "#f0b84a";
const TEAL = "#6fd6c2";
const CREAM = "#f6ead2";

export interface RoomView {
  id: string;
  game: DuelGame;
  gameName: string;
  gameAt: string;
  status: "invited" | "playing" | "done" | "declined";
  side: "host" | "guest";
  opponent: string;
  /** Ce que ce joueur a le droit de voir de la partie (propre à chaque jeu). */
  state: unknown;
  myTurn: boolean;
  result: "won" | "lost" | "draw" | null;
  resigned: boolean;
  version: number;
}

const btn = "min-h-11 rounded-full px-5 text-sm font-bold uppercase tracking-wide transition active:translate-y-px disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2";

/** Un pion : un X doré ou un rond turquoise, tracés comme à la craie. */
function Pion({ mark }: { mark: "X" | "O" }) {
  return mark === "X" ? (
    <svg viewBox="0 0 40 40" className="h-3/5 w-3/5" aria-hidden>
      <path d="M8 8 32 32M32 8 8 32" stroke={GOLD} strokeWidth="5.5" strokeLinecap="round" fill="none" />
    </svg>
  ) : (
    <svg viewBox="0 0 40 40" className="h-3/5 w-3/5" aria-hidden>
      <circle cx="20" cy="20" r="12" stroke={TEAL} strokeWidth="5.5" fill="none" />
    </svg>
  );
}

function Board({ state, canPlay, pending, onPlay }: { state: MorpionState; canPlay: boolean; pending: boolean; onPlay: (cell: number) => void }) {
  return (
    <div className="mx-auto grid w-full max-w-[22rem] grid-cols-3 gap-2" role="grid" aria-label="La grille du morpion">
      {state.cells.map((c, i) => {
        const inLine = state.line?.includes(i) ?? false;
        const free = c === null && canPlay && !pending;
        return (
          <button
            key={i}
            type="button"
            role="gridcell"
            disabled={!free}
            onClick={() => onPlay(i)}
            aria-label={`Case ${i + 1}, ${c === null ? "vide" : c === "X" ? "croix" : "rond"}`}
            className="grid aspect-square place-items-center rounded-2xl border-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default"
            style={{
              background: inLine ? "rgba(240,184,74,.22)" : "rgba(0,0,0,.28)",
              borderColor: inLine ? GOLD : free ? "#8a5a3c" : "#4a2b27",
              outlineColor: GOLD,
            }}
          >
            {c && <Pion mark={c} />}
          </button>
        );
      })}
    </div>
  );
}

/** Une partie de duel, vue par l'un des deux joueurs. Elle se rafraîchit toute seule quand l'autre joue. */
export function DuelRoom({ view }: { view: RoomView }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  // Toutes les deux secondes et demie, tant que l'écran est visible : l'autre a-t-il joué ?
  useEffect(() => {
    if (view.status === "done" || view.status === "declined") return;
    let stop = false;
    const check = async () => {
      if (stop || document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/duel/${view.id}`, { cache: "no-store" });
        if (!res.ok) return;
        const { version } = (await res.json()) as { version?: number };
        if (!stop && typeof version === "number" && version !== view.version) router.refresh();
      } catch {
        /* hors ligne : on redemande plus tard */
      }
    };
    const timer = window.setInterval(check, 2500);
    document.addEventListener("visibilitychange", check);
    return () => {
      stop = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [view.id, view.version, view.status, router]);

  const run = (fn: () => Promise<DuelState>) =>
    start(async () => {
      const r = await fn();
      setError(r.status === "error" ? r.message : null);
      router.refresh();
    });

  const mine = view.side === "host" ? "X" : "O";
  const playing = view.status === "playing";
  const naval = view.game === "bataille";
  const nav = naval ? (view.state as NavalView) : null;
  const morp = view.game === "morpion" ? (view.state as MorpionState) : null;
  const c4 = view.game === "puissance4" ? (view.state as Connect4State) : null;

  let headline = "";
  if (view.status === "invited") headline = view.side === "guest" ? `${view.opponent} te défie ${view.gameAt}` : `En attente de ${view.opponent}…`;
  else if (view.status === "declined") headline = `${view.opponent} a refusé le défi`;
  else if (playing && nav?.phase === "placing") headline = nav.iAmReady ? `${view.opponent} place sa flotte…` : "Place ta flotte";
  else if (playing) headline = view.myTurn ? (naval ? "À toi de tirer" : "À toi de jouer") : `${view.opponent} ${naval ? "vise" : "réfléchit"}…`;
  else if (view.result === "won") headline = view.resigned ? `${view.opponent} abandonne : tu gagnes` : naval ? "Flotte ennemie coulée : gagné !" : "Gagné !";
  else if (view.result === "lost") headline = view.resigned ? "Tu as abandonné" : naval ? `${view.opponent} a coulé ta flotte` : `${view.opponent} gagne`;
  else headline = "Match nul";

  return (
    <div className="rounded-[2rem] border p-4 sm:p-6" style={{ background: "linear-gradient(180deg, #1b1214 0%, #2a1719 100%)", borderColor: "#5a2f2b", color: CREAM, colorScheme: "dark" }}>
      <p className="text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
        {view.gameName} · contre {view.opponent}
      </p>
      <h1 className="mt-1 font-display text-3xl font-extrabold uppercase leading-tight tracking-wide" style={{ color: GOLD }} role="status" aria-live="polite" data-testid="duel-headline">
        {headline}
      </h1>

      {(playing || view.status === "done") && nav && (
        <div className="mt-4">
          <NavalBoard view={nav} canAct={playing && view.myTurn} pending={pending} opponent={view.opponent} onMove={(move) => run(() => moveAction(view.id, move))} />
        </div>
      )}
      {(playing || view.status === "done") && c4 && (
        <>
          <p className="mt-1 text-sm" style={{ color: "#d9c9a8" }}>
            Tu joues les <b style={{ color: view.side === "host" ? "#ff6b57" : GOLD }}>{view.side === "host" ? "rouges" : "jaunes"}</b>
            {c4.over ? "" : playing ? ` · ${c4.next === (view.side === "host" ? "R" : "Y") ? "à toi" : `à ${view.opponent}`}` : ""}.
          </p>
          <div className="mt-4">
            <Connect4Board state={c4} canPlay={playing && view.myTurn} pending={pending} onPlay={(col) => run(() => moveAction(view.id, col))} />
          </div>
        </>
      )}
      {(playing || view.status === "done") && morp && (
        <>
          <p className="mt-1 text-sm" style={{ color: "#d9c9a8" }}>
            Tu joues les <b style={{ color: mine === "X" ? GOLD : TEAL }}>{mine === "X" ? "croix" : "ronds"}</b>
            {morp.over ? "" : playing ? ` · ${morp.next === mine ? "à toi" : `à ${view.opponent}`}` : ""}.
          </p>
          <div className="mt-4">
            <Board state={morp} canPlay={playing && view.myTurn} pending={pending} onPlay={(cell) => run(() => moveAction(view.id, cell))} />
          </div>
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {view.status === "invited" && view.side === "guest" && (
          <>
            <button type="button" className={btn} style={{ background: GOLD, color: "#2a1719", outlineColor: GOLD }} disabled={pending} onClick={() => run(() => answerAction(view.id, true))}>
              Relever le défi
            </button>
            <button type="button" className={btn} style={{ background: "rgba(0,0,0,.35)", color: CREAM, border: "1px solid #6b3b33", outlineColor: GOLD }} disabled={pending} onClick={() => run(() => answerAction(view.id, false))}>
              Refuser
            </button>
          </>
        )}
        {view.status === "invited" && view.side === "host" && (
          <button type="button" className={btn} style={{ background: "rgba(0,0,0,.35)", color: CREAM, border: "1px solid #6b3b33", outlineColor: GOLD }} disabled={pending} onClick={() => run(() => removeAction(view.id))}>
            Retirer le défi
          </button>
        )}
        {playing && !asking && (
          <button type="button" className={btn} style={{ background: "rgba(0,0,0,.35)", color: "#d9c9a8", border: "1px solid #6b3b33", outlineColor: GOLD }} onClick={() => setAsking(true)}>
            Abandonner la partie
          </button>
        )}
        {playing && asking && (
          <>
            <span className="text-sm" style={{ color: "#d9c9a8" }}>
              {view.opponent} gagnera la partie.
            </span>
            <button type="button" className={btn} style={{ background: "#c23a30", color: CREAM, outlineColor: GOLD }} disabled={pending} onClick={() => run(() => resignAction(view.id))}>
              Oui, abandonner
            </button>
            <button type="button" className={btn} style={{ background: "rgba(0,0,0,.35)", color: CREAM, border: "1px solid #6b3b33", outlineColor: GOLD }} onClick={() => setAsking(false)}>
              Non, continuer
            </button>
          </>
        )}
        {view.status === "done" && (
          <button type="button" className={btn} style={{ background: GOLD, color: "#2a1719", outlineColor: GOLD }} disabled={pending} onClick={() => run(() => rematchAction(view.id))}>
            Proposer la revanche
          </button>
        )}
        {(view.status === "done" || view.status === "declined") && (
          <button type="button" className={btn} style={{ background: "rgba(0,0,0,.35)", color: CREAM, border: "1px solid #6b3b33", outlineColor: GOLD }} disabled={pending} onClick={() => run(() => removeAction(view.id))}>
            Retirer cette partie de ma liste
          </button>
        )}
      </div>
      {error && (
        <p className="mt-3 text-sm font-bold" style={{ color: "#ff9b8a" }} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
