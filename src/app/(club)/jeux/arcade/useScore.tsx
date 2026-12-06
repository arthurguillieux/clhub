"use client";

import { useCallback, useEffect, useState } from "react";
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

/**
 * « Figer » the page while a game is on: no scrolling, no pull-to-refresh, no selection under a thumb
 * that slips off an arrow. The cabinet is brought into view when the game starts; everything is
 * released at game over (or on leaving the page).
 */
export function useGameLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    root.dataset.arcadePlaying = "1";
    document.querySelector("[data-arcade-cabinet]")?.scrollIntoView({ block: "center" });
    // iOS Safari ignores overflow:hidden on body for touch drags: stop them where they start.
    const stop = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-arcade-cabinet]") && e.cancelable) e.preventDefault();
    };
    const noMenu = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-arcade-cabinet]")) e.preventDefault();
    };
    document.addEventListener("touchmove", stop, { passive: false });
    document.addEventListener("contextmenu", noMenu);
    return () => {
      delete root.dataset.arcadePlaying;
      document.removeEventListener("touchmove", stop);
      document.removeEventListener("contextmenu", noMenu);
    };
  }, [active]);
}

/** « HI 1 240 » and how far from it you are: the arcade's own challenge, against your own record. */
export function HiLine({ best, score, better = "high", unit = "pts" }: { best: number | null; score: number; better?: "high" | "low"; unit?: string }) {
  if (best === null) return <span className="whitespace-nowrap text-[#8a8aa8]">HI —</span>;
  const nf = new Intl.NumberFormat("fr-FR");
  if (better === "low") return <span className="whitespace-nowrap text-[#ffcc29]">HI {nf.format(best)} {unit}</span>;
  if (score > best) return <span className="animate-pulse whitespace-nowrap text-[#ffcc29]">RECORD BATTU !</span>;
  return (
    <span className="whitespace-nowrap text-[#ffcc29]">
      HI {nf.format(best)} <span className="text-base text-[#8a8aa8]">· −{nf.format(best - score + 1)}</span>
    </span>
  );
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
export function DPad({ onDir, overlay }: { onDir: (d: "up" | "down" | "left" | "right") => void; overlay?: boolean }) {
  const b = `grid ${overlay ? "h-20 w-20 text-3xl" : "h-16 w-16 text-2xl"} place-items-center rounded-lg border-2 border-[#2d2d52] bg-[#12122a] text-[#e8e8f4] active:bg-[#2d2d52] select-none [touch-action:none]`;
  // Overlay: the cross floats, see-through, over the screen itself (the thumb stays on the game).
  const cls = overlay ? "absolute inset-x-0 bottom-3 mx-auto grid w-fit grid-cols-3 gap-1 opacity-45 md:hidden" : "mx-auto mt-3 grid w-fit grid-cols-3 gap-1 md:hidden";
  return (
    <div className={cls} onTouchStart={overlay ? (e) => e.stopPropagation() : undefined} onTouchMove={overlay ? (e) => e.stopPropagation() : undefined} aria-label="Commandes" onContextMenu={(e) => e.preventDefault()}>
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
