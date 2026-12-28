"use client";

import { useState, type CSSProperties } from "react";
import { P } from "./palette";

/** « Recommencer », in the games where nothing brings back what was done: it asks first, unless there is nothing to lose. */
export function StartOver({ question, className, style, loses, onRestart }: { question: string; className: string; style: CSSProperties; loses: boolean; onRestart: () => void }) {
  const [asked, setAsked] = useState(false);
  if (!asked || !loses)
    return (
      <button type="button" className={className} style={style} onClick={() => (loses ? setAsked(true) : onRestart())}>
        Recommencer
      </button>
    );
  return (
    <div role="group" aria-label="Recommencer le niveau" className="flex w-full flex-wrap items-center justify-center gap-2 rounded-2xl border-[1.5px] px-3 py-3" style={{ background: P.butter, borderColor: P.butterD }}>
      <p className="w-full text-center text-sm font-bold" style={{ color: P.sageInk }}>
        {question}
      </p>
      <button
        type="button"
        className={className}
        style={{ ...style, background: P.blush, borderColor: P.blushD }}
        onClick={() => {
          setAsked(false);
          onRestart();
        }}
      >
        Recommencer le niveau
      </button>
      <button type="button" autoFocus className={className} style={style} onClick={() => setAsked(false)}>
        Continuer ma partie
      </button>
    </div>
  );
}
