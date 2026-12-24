"use client";

import { P, SERIF } from "./palette";

/** « ‹ Niveau 3 › »: back to the levels already opened, and on to the next one once it is open. */
export function LevelBar({ level, best, last, onGo }: { level: number; best: number; last?: number; onGo: (n: number) => void }) {
  const canNext = level < best && (last === undefined || level < last);
  const btn = "grid h-11 w-11 place-items-center rounded-full border-[1.5px] text-xl font-bold disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2";
  const style = { background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD };
  return (
    <div className="flex items-center justify-center gap-3">
      <button type="button" className={btn} style={style} disabled={level <= 1} onClick={() => onGo(level - 1)} aria-label="Niveau précédent">
        ‹
      </button>
      <span className={`min-w-28 text-center text-xl ${SERIF}`} style={{ color: P.sageInk }}>
        Niveau {level}
      </span>
      <button type="button" className={btn} style={style} disabled={!canNext} onClick={() => onGo(level + 1)} aria-label="Niveau suivant">
        ›
      </button>
    </div>
  );
}
