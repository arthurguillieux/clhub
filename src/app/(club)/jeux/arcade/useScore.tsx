"use client";

import { useCallback, useState } from "react";
import { submitScoreAction, type ScoreResult } from "./actions";

/** Sends a finished game's score once and keeps what it changed on the boards. */
export function useScore(gameId: string) {
  const [result, setResult] = useState<ScoreResult | null>(null);
  const submit = useCallback(
    async (score: number) => {
      setResult(null);
      try {
        setResult(await submitScoreAction(gameId, score));
      } catch {
        setResult({ ok: false, message: "Score non enregistré (pas de connexion ?)." });
      }
    },
    [gameId],
  );
  return { result, submit, reset: () => setResult(null) };
}

export function Banner({ result }: { result: ScoreResult | null }) {
  if (!result) return null;
  if (!result.ok) return <p className="text-lg text-[#ff4d5e]">{result.message}</p>;
  const line = result.club ? "RECORD DU CLUB !" : result.weekLeader ? "N°1 DE LA SEMAINE !" : result.personalBest ? "NOUVEAU RECORD PERSO !" : "Score enregistré";
  return <p className={`text-xl uppercase tracking-widest ${result.club || result.weekLeader || result.personalBest ? "animate-pulse text-[#ffcc29]" : "text-[#8a8aa8]"}`}>{line}</p>;
}

/** The screen's end-of-game curtain. */
export function Curtain({ title, lines, onAgain, children }: { title: string; lines: string[]; onAgain: () => void; children?: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/80 p-4 text-center">
      <p className="text-5xl uppercase tracking-[0.2em] text-[#ff3ec9]" style={{ textShadow: "0 0 18px #ff3ec9" }}>
        {title}
      </p>
      {lines.map((l) => (
        <p key={l} className="text-2xl text-[#e8e8f4]">
          {l}
        </p>
      ))}
      {children}
      <button type="button" onClick={onAgain} className="mt-2 min-h-12 rounded-md border-2 border-[#29e0ff] px-6 text-2xl uppercase tracking-widest text-[#29e0ff] hover:bg-[#29e0ff]/15" style={{ textShadow: "0 0 8px #29e0ff" }}>
        Rejouer
      </button>
    </div>
  );
}

/** Four arrows for a thumb: the arcade's touch controls. */
export function DPad({ onDir }: { onDir: (d: "up" | "down" | "left" | "right") => void }) {
  const b = "grid h-14 w-14 place-items-center rounded-lg border-2 border-[#2d2d52] bg-[#12122a] text-2xl text-[#e8e8f4] active:bg-[#2d2d52] select-none touch-manipulation";
  return (
    <div className="mx-auto mt-3 grid w-fit grid-cols-3 gap-1 md:hidden" aria-label="Commandes">
      <span />
      <button type="button" className={b} onPointerDown={() => onDir("up")} aria-label="Haut">
        ▲
      </button>
      <span />
      <button type="button" className={b} onPointerDown={() => onDir("left")} aria-label="Gauche">
        ◀
      </button>
      <button type="button" className={b} onPointerDown={() => onDir("down")} aria-label="Bas">
        ▼
      </button>
      <button type="button" className={b} onPointerDown={() => onDir("right")} aria-label="Droite">
        ▶
      </button>
    </div>
  );
}
