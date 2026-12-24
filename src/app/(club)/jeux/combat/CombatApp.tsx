"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DamageCounter } from "../degats/DamageCounter";
import { LifeCounter } from "./LifeCounter";
import { useAwake } from "./useAwake";

type Mode = "deg" | "pv";
const MODE_KEY = "clhub:jeux:combat-mode";

const pill = "min-h-11 whitespace-nowrap rounded-full px-4 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

/** The shell: the way out and the two tabs, on top of whichever counter is open. */
export function CombatApp() {
  const [mode, setMode] = useState<Mode>("deg");
  useAwake();

  useEffect(() => {
    // Read after mount only: the server has no storage to read.
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
      if (window.localStorage.getItem(MODE_KEY) === "pv") setMode("pv");
    } catch {
      // Blocked storage: the damage tab it is.
    }
  }, []);

  const pick = (m: Mode) => {
    setMode(m);
    try {
      window.localStorage.setItem(MODE_KEY, m);
    } catch {
      // Not kept, still works.
    }
  };
  const tab = (m: Mode) => ({ background: mode === m ? "rgba(255,203,5,.18)" : "rgba(255,255,255,.12)", border: `2px solid ${mode === m ? "#ffcb05" : "rgba(255,255,255,.35)"}`, color: mode === m ? "#ffcb05" : "#fff" });

  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-hidden" style={{ background: "#0e1330", color: "#fff", colorScheme: "dark", touchAction: "manipulation" }}>
      <div className="flex shrink-0 items-center gap-2 px-3 py-2" style={{ background: "#10131f" }}>
        <Link href="/jouer" className={`${pill} grid place-items-center`} style={{ background: "rgba(255,255,255,.12)", border: "2px solid rgba(255,255,255,.35)" }}>
          ← Jouer
        </Link>
        <div role="tablist" aria-label="Combat" className="flex flex-1 gap-2">
          <button type="button" role="tab" aria-selected={mode === "deg"} onClick={() => pick("deg")} className={`${pill} flex-1`} style={tab("deg")}>
            Dégâts
          </button>
          <button type="button" role="tab" aria-selected={mode === "pv"} onClick={() => pick("pv")} className={`${pill} flex-1`} style={tab("pv")}>
            Points de vie
          </button>
        </div>
      </div>
      {mode === "deg" ? <DamageCounter /> : <LifeCounter />}
    </div>
  );
}
