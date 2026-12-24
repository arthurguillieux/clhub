"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BENCH_MAX, DAMAGE_COLORS, DAMAGE_MAX, DAMAGE_STEP, EMPTY_DAMAGE, dropBench, readDamage, retreat, stepBench, stepDamage, type DamageColor, type DamageState } from "@/modules/jeux/domain/damage";

const STORAGE_KEY = "clhub:jeux:degats";

/** The arena's colours: yellow digits on a background of one's choice among six. */
const YELLOW = "#ffcb05";
const INK = "#1d2b6b";

type Side = "mine" | "theirs";

const SKIN: Record<DamageColor, { name: string; from: string; to: string; edge: string }> = {
  rouge: { name: "Rouge", from: "#e8412f", to: "#b3201a", edge: "#ff8a6b" },
  bleu: { name: "Bleu", from: "#3a6be0", to: "#213e9c", edge: "#8fb0ff" },
  vert: { name: "Vert", from: "#2fae5f", to: "#167a3d", edge: "#8ff0b0" },
  violet: { name: "Violet", from: "#8e55e0", to: "#5a2fa8", edge: "#c9a6ff" },
  rose: { name: "Rose", from: "#e2569c", to: "#a82a6b", edge: "#ffa6d0" },
  noir: { name: "Noir", from: "#3a3f52", to: "#14171f", edge: "#9aa3bd" },
};

/** A drawn ball, no logo: red on top, white below, a band and a button. */
function Ball({ size, className }: { size: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#fff" stroke="#10131f" strokeWidth="6" />
      <path d="M4 50a46 46 0 0 1 92 0z" fill="#ee1515" stroke="#10131f" strokeWidth="6" strokeLinejoin="round" />
      <path d="M4 50h92" stroke="#10131f" strokeWidth="6" />
      <circle cx="50" cy="50" r="13" fill="#fff" stroke="#10131f" strokeWidth="6" />
      <circle cx="50" cy="50" r="5" fill="#fff" stroke="#10131f" strokeWidth="2" />
    </svg>
  );
}

/** + or −: one tap is one step, a finger kept down keeps going. */
function StepButton({ label, direction, disabled, onStep, children }: { label: string; direction: 1 | -1; disabled: boolean; onStep: (d: 1 | -1) => void; children: ReactNode }) {
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const every = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const stop = useCallback(() => {
    clearTimeout(wait.current);
    clearInterval(every.current);
  }, []);
  useEffect(() => stop, [stop]);
  // A button that becomes unavailable (0 or 990 reached) lets go of the finger by itself.
  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);
  const plus = direction === 1;
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={() => {
        stop();
        onStep(direction);
        wait.current = setTimeout(() => {
          every.current = setInterval(() => onStep(direction), 110);
        }, 420);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={(e) => {
        // A pointer already stepped on press; a click with no pointer is the keyboard.
        if (e.detail === 0) onStep(direction);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="grid h-[4.75rem] flex-1 place-items-center rounded-3xl text-5xl font-black leading-none transition-transform active:scale-95 disabled:opacity-35 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
      style={{
        touchAction: "manipulation",
        userSelect: "none",
        WebkitTouchCallout: "none",
        background: plus ? YELLOW : "rgba(255,255,255,.14)",
        color: plus ? INK : "#fff",
        border: plus ? "3px solid #fff3b0" : "3px solid rgba(255,255,255,.55)",
        boxShadow: plus ? "0 6px 0 #b8900a" : "0 6px 0 rgba(0,0,0,.28)",
      }}
    >
      {children}
    </button>
  );
}

/** One counter. The one across the board is turned upside down so its player reads it the right way up. */
function Counter({ color, value, who, target, flipped, big, bench, onStep, onReset, onColor, onRetreat, onBenchStep, onBenchDrop }: { color: DamageColor; value: number; who: string; target: string; flipped?: boolean; big?: boolean; bench: number[]; onStep: (d: 1 | -1) => void; onReset: () => void; onColor: (c: DamageColor) => void; onRetreat: (take: number | null) => void; onBenchStep: (i: number, d: 1 | -1) => void; onBenchDrop: (i: number) => void }) {
  const skin = SKIN[color];
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const chip = { background: "rgba(0,0,0,.28)", border: "2px solid rgba(255,255,255,.4)" };
  const chipClass = "min-h-11 whitespace-nowrap rounded-full px-3 text-sm font-bold text-white disabled:opacity-35 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";
  return (
    <section aria-label={target ? `Compteur ${who}` : "Compteur de dégâts"} className="relative flex min-h-0 flex-1 flex-col justify-between gap-2 overflow-hidden px-4 pb-4 pt-3" style={{ background: `linear-gradient(180deg, ${skin.from} 0%, ${skin.to} 100%)`, transform: flipped ? "rotate(180deg)" : undefined }}>
      <Ball size={big ? 340 : 230} className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[.09]" />
      <div className="relative flex items-center justify-between gap-2">
        <span className="rounded-full px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider" style={{ background: "rgba(0,0,0,.28)", color: "#fff", border: `2px solid ${skin.edge}` }}>
          {who}
        </span>
        <button type="button" aria-expanded={picking} aria-label={target ? (flipped ? "Choisir la couleur du compteur de l'adversaire" : "Choisir la couleur de ton compteur") : "Choisir la couleur du compteur"} onClick={() => setPicking((v) => !v)} className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white" style={{ background: "rgba(0,0,0,.28)", border: "2px solid rgba(255,255,255,.4)" }}>
          <span aria-hidden="true" className="h-4 w-4 rounded-full" style={{ background: "conic-gradient(#e8412f, #3a6be0, #2fae5f, #8e55e0, #e2569c, #3a3f52, #e8412f)", border: "2px solid #fff" }} />
          Couleur
        </button>
        <button type="button" onClick={onReset} disabled={value === 0} aria-label={target ? `Remettre à 0 les dégâts ${target}` : "Remettre à 0 le compteur"} className="min-h-11 whitespace-nowrap rounded-full px-3 text-sm font-bold text-white disabled:opacity-35 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white" style={{ background: "rgba(0,0,0,.28)", border: "2px solid rgba(255,255,255,.4)" }}>
          Remettre à 0
        </button>
      </div>
      <div role="group" aria-label={target ? `Banc ${who.toLowerCase()}` : "Banc"} className="relative flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-extrabold uppercase tracking-wider text-white/80">Banc</span>
        {bench.map((d, i) => (
          <button key={i} type="button" aria-expanded={open === i} aria-label={`Banc, place ${i + 1} : ${d} dégâts`} onClick={() => setOpen((v) => (v === i ? null : i))} className={`${chipClass} min-w-11 tabular-nums`} style={{ ...chip, border: open === i ? "2px solid #fff" : chip.border, color: YELLOW }}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => onRetreat(null)} disabled={bench.length >= BENCH_MAX} aria-label={target ? `Mettre sur le banc le Pokémon ${who.toLowerCase()}, avec ses dégâts` : "Mettre sur le banc, avec ses dégâts"} className={chipClass} style={chip}>
          ↓ Retraite
        </button>
      </div>
      {open !== null && bench[open] !== undefined && (
        <div role="group" aria-label={`Place ${open + 1} du banc`} className="absolute inset-x-3 top-[6.4rem] z-10 flex flex-col gap-2 rounded-2xl p-3" style={{ background: "rgba(10,12,30,.9)", border: "2px solid rgba(255,255,255,.3)" }}>
          <p className="m-0 text-center text-sm font-bold text-white">
            Sur le banc : <b style={{ color: YELLOW }}>{bench[open]}</b> dégâts
          </p>
          <div className="flex gap-2">
            <button type="button" aria-label={`Retirer ${DAMAGE_STEP} dégâts à la place ${open + 1} du banc`} disabled={bench[open] <= 0} onClick={() => onBenchStep(open, -1)} className={`${chipClass} flex-1 text-lg`} style={chip}>
              −
            </button>
            <button type="button" aria-label={`Ajouter ${DAMAGE_STEP} dégâts à la place ${open + 1} du banc`} disabled={bench[open] >= DAMAGE_MAX} onClick={() => onBenchStep(open, 1)} className={`${chipClass} flex-1 text-lg`} style={chip}>
              +
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onRetreat(open);
              setOpen(null);
            }}
            className={chipClass}
            style={{ background: "rgba(255,203,5,.18)", border: `2px solid ${YELLOW}` }}
          >
            Le faire monter (l&apos;actif prend sa place)
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onBenchDrop(open);
                setOpen(null);
              }}
              className={`${chipClass} flex-1`}
              style={chip}
            >
              Retirer du banc
            </button>
            <button type="button" onClick={() => setOpen(null)} className={`${chipClass} flex-1`} style={chip}>
              Fermer
            </button>
          </div>
        </div>
      )}
      {picking && (
        <div role="group" aria-label="Couleur de fond" className="absolute inset-x-3 top-[3.6rem] z-10 flex justify-between gap-1 rounded-2xl p-2" style={{ background: "rgba(10,12,30,.82)", border: "2px solid rgba(255,255,255,.3)" }}>
          {DAMAGE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={SKIN[c].name}
              aria-pressed={c === color}
              onClick={() => {
                onColor(c);
                setPicking(false);
              }}
              className="h-11 w-11 shrink-0 rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{ background: `linear-gradient(180deg, ${SKIN[c].from}, ${SKIN[c].to})`, border: c === color ? "4px solid #fff" : "3px solid rgba(255,255,255,.35)" }}
            />
          ))}
        </div>
      )}
      <p role="status" aria-label={`Dégâts ${target}`.trim()} className="relative m-0 flex flex-1 flex-col items-center justify-center text-center font-display font-black leading-none tabular-nums" style={{ fontSize: big ? "min(34vw, 24dvh, 10rem)" : "min(26vw, 15dvh, 7.5rem)", color: YELLOW, WebkitTextStroke: `${big ? 7 : 5}px ${INK}`, paintOrder: "stroke fill", textShadow: `0 6px 0 ${INK}, 0 0 28px rgba(255,203,5,.35)` }}>
        {value}
        <span className="mt-2 text-xs font-extrabold uppercase tracking-[.3em]" style={{ color: "#fff", WebkitTextStroke: 0, textShadow: "none", opacity: 0.85 }}>
          dégâts
        </span>
      </p>
      <div className="relative flex gap-3">
        <StepButton label={`Retirer ${DAMAGE_STEP} dégâts ${target}`.trim()} direction={-1} disabled={value <= 0} onStep={onStep}>
          −
        </StepButton>
        <StepButton label={`Ajouter ${DAMAGE_STEP} dégâts ${target}`.trim()} direction={1} disabled={value >= DAMAGE_MAX} onStep={onStep}>
          +
        </StepButton>
      </div>
    </section>
  );
}

/** Keeps the phone awake while it lies on the board. */
function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const ask = () => {
      navigator.wakeLock
        ?.request("screen")
        .then((l) => {
          if (gone) void l.release();
          else lock = l;
        })
        .catch(() => undefined);
    };
    ask();
    const back = () => document.visibilityState === "visible" && ask();
    document.addEventListener("visibilitychange", back);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", back);
      void lock?.release().catch(() => undefined);
    };
  }, []);
}

export function DamageCounter() {
  const [state, setState] = useState<DamageState>(EMPTY_DAMAGE);
  const [hydrated, setHydrated] = useState(false);
  useAwake();

  useEffect(() => {
    // Read after mount only: on the server there is no storage, and reading it earlier would not match what the server drew.
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
      if (raw) setState(readDamage(JSON.parse(raw)));
    } catch {
      // Blocked or corrupt storage: start from zero.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the counters still work, they just are not kept.
    }
  }, [state, hydrated]);

  const step = (side: Side) => (d: 1 | -1) => setState((s) => (side === "mine" ? { ...s, mine: stepDamage(s.mine, d) } : { ...s, theirs: stepDamage(s.theirs ?? 0, d) }));
  const reset = (side: Side) => () => setState((s) => ({ ...s, [side]: 0 }));
  const recolor = (side: Side) => (c: DamageColor) => setState((s) => (side === "mine" ? { ...s, mineColor: c } : { ...s, theirsColor: c }));
  const benchKey = (side: Side) => (side === "mine" ? "benchMine" : "benchTheirs") as "benchMine" | "benchTheirs";
  const setBench = (side: Side, bench: number[]) => (s: DamageState): DamageState => ({ ...s, [benchKey(side)]: bench });
  const goRetreat = (side: Side) => (take: number | null) =>
    setState((s) => {
      const r = retreat(side === "mine" ? s.mine : (s.theirs ?? 0), s[benchKey(side)], take);
      if (!r) return s;
      return { ...setBench(side, r.bench)(s), [side]: r.active };
    });
  const benchStep = (side: Side) => (i: number, d: 1 | -1) => setState((s) => setBench(side, stepBench(s[benchKey(side)], i, d))(s));
  const benchDrop = (side: Side) => (i: number) => setState((s) => setBench(side, dropBench(s[benchKey(side)], i))(s));
  const two = state.theirs !== null;

  const pill = "min-h-11 whitespace-nowrap rounded-full px-4 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";
  const pillStyle = { background: "rgba(255,255,255,.12)", border: "2px solid rgba(255,255,255,.35)" };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-hidden" style={{ background: "#0e1330", color: "#fff", colorScheme: "dark", touchAction: "manipulation" }}>
      {two && <Counter color={state.theirsColor} flipped value={state.theirs ?? 0} who="Adversaire" target="à l'adversaire" onStep={step("theirs")} onReset={reset("theirs")} onColor={recolor("theirs")} bench={state.benchTheirs} onRetreat={goRetreat("theirs")} onBenchStep={benchStep("theirs")} onBenchDrop={benchDrop("theirs")} />}

      {/* The strip across the middle: the way out, and the choice of one counter or two. */}
      <div className="relative flex shrink-0 items-center justify-between gap-2 px-3 py-2" style={{ background: "#10131f", borderTop: two ? "4px solid #10131f" : undefined, borderBottom: two ? "4px solid #10131f" : undefined }}>
        <Link href="/jouer" className={`${pill} grid place-items-center`} style={pillStyle}>
          ← Jouer
        </Link>
        {two && <Ball size={44} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />}
        {two ? (
          <button type="button" onClick={() => setState((s) => ({ ...s, theirs: null }))} className={pill} style={pillStyle}>
            Un seul compteur
          </button>
        ) : (
          <button type="button" onClick={() => setState((s) => ({ ...s, theirs: 0 }))} className={pill} style={{ ...pillStyle, background: "rgba(255,203,5,.18)", border: `2px solid ${YELLOW}` }}>
            ＋ Ajouter l&apos;adversaire
          </button>
        )}
      </div>

      <Counter color={state.mineColor} value={state.mine} who={two ? "Toi" : "Dégâts"} target={two ? "à toi" : ""} big={!two} onStep={step("mine")} onReset={reset("mine")} onColor={recolor("mine")} bench={state.benchMine} onRetreat={goRetreat("mine")} onBenchStep={benchStep("mine")} onBenchDrop={benchDrop("mine")} />
    </div>
  );
}
