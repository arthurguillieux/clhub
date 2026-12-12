"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { STEP, blocker, freeThreads, headDir, makeLevel, type Level, type Thread } from "@/modules/salon/domain/pelote";
import { Plant, WoolBall } from "../Decor";
import { P, SERIF, WOOLS } from "../palette";

const C = 40; // one cell, in drawing units
const PAD = 16;
const KEY = "salon-pelote";

// --- Where the player is: the level, and how far they have been. Kept on this device only (no scores in the Salon).
const listeners = new Set<() => void>();
const read = (): string => {
  try {
    return localStorage.getItem(KEY) ?? "1:1";
  } catch {
    return "1:1";
  }
};
const parse = (s: string): { n: number; best: number } => {
  const [a, b] = s.split(":").map((x) => Number.parseInt(x, 10));
  const n = Number.isFinite(a) && a! > 0 ? a! : 1;
  return { n, best: Math.max(n, Number.isFinite(b) && b! > 0 ? b! : 1) };
};
function save(n: number, best: number) {
  try {
    localStorage.setItem(KEY, `${n}:${Math.max(n, best)}`);
  } catch {
    /* private mode: the progress just doesn't stick */
  }
  listeners.forEach((f) => f());
}

type Pt = [number, number];
const centre = ([x, y]: [number, number]): Pt => [PAD + x * C + C / 2, PAD + y * C + C / 2];
const lengthOf = (poly: Pt[]) => poly.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - poly[i - 1]![0], p[1] - poly[i - 1]![1]) : 0), 0);

/** The part of a polyline between two distances from its start. */
function slice(poly: Pt[], from: number, to: number): Pt[] {
  const out: Pt[] = [];
  let at = 0;
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1]!;
    const b = poly[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const s0 = Math.max(from, at);
    const s1 = Math.min(to, at + len);
    if (s1 > s0 && len > 0) {
      const p0: Pt = [a[0] + ((b[0] - a[0]) * (s0 - at)) / len, a[1] + ((b[1] - a[1]) * (s0 - at)) / len];
      const p1: Pt = [a[0] + ((b[0] - a[0]) * (s1 - at)) / len, a[1] + ((b[1] - a[1]) * (s1 - at)) / len];
      if (!out.length) out.push(p0);
      out.push(p1);
    }
    at += len;
  }
  return out;
}

/** A thread's body in drawing units, and the straight road it takes out of the board. */
function shape(level: Level, t: Thread) {
  const pts = t.cells.map(centre);
  const head = pts[pts.length - 1]!;
  const d = STEP[headDir(t)];
  const len = lengthOf(pts);
  const reach = Math.max(level.cols, level.rows) * C + len + 2 * C;
  const road: Pt[] = [...pts, [head[0] + d[0] * reach, head[1] + d[1] * reach]];
  return { pts, road, len, reach, dir: d };
}

const pathOf = (poly: Pt[]) => poly.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6f8c68]";
const pill = (bg: string, fg: string) => `${ring} min-h-11 rounded-full px-4 text-sm font-bold transition active:translate-y-px disabled:opacity-40 ${bg} ${fg}`;

function Board({ level, onSolved, onNext }: { level: Level; onSolved: () => void; onNext: () => void }) {
  const [pulled, setPulled] = useState<ReadonlySet<number>>(new Set());
  const [history, setHistory] = useState<number[]>([]);
  const [offs, setOffs] = useState<Record<number, number>>({});
  const [shake, setShake] = useState<{ id: number; at: number } | null>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const starts = useRef(new Map<number, { t0: number; dur: number; reach: number }>());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const solvedOnce = useRef(false);
  const shapes = useMemo(() => new Map(level.threads.map((t) => [t.id, shape(level, t)])), [level]);

  // One loop for the whole board: it only moves the threads that are leaving.
  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      if (starts.current.size) {
        const next: Record<number, number> = {};
        for (const [id, s] of starts.current) {
          const k = Math.min(1, (now - s.t0) / s.dur);
          if (k >= 1) starts.current.delete(id);
          else next[id] = s.reach * k * k;
        }
        setOffs(next);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const pending = timers.current;
    return () => {
      cancelAnimationFrame(raf);
      for (const t of pending) clearTimeout(t);
    };
  }, []);

  const left = level.threads.length - pulled.size;
  const solved = left === 0;
  useEffect(() => {
    if (solved && !solvedOnce.current) {
      solvedOnce.current = true;
      onSolved();
    }
  }, [solved, onSolved]);

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  function pull(t: Thread, now: number) {
    if (pulled.has(t.id)) return;
    const b = blocker(level, pulled, t.id);
    if (b) {
      setShake({ id: t.id, at: now });
      setFlash(b.id);
      later(() => setFlash((f) => (f === b.id ? null : f)), 900);
      return;
    }
    const sh = shapes.get(t.id)!;
    starts.current.set(t.id, { t0: now, dur: 280 + sh.reach * 0.55, reach: sh.reach });
    setPulled(new Set([...pulled, t.id]));
    setOffs((o) => ({ ...o, [t.id]: 0 }));
    setHistory([...history, t.id]);
    setHint(null);
  }

  function undo() {
    const id = history[history.length - 1];
    if (id === undefined) return;
    starts.current.delete(id);
    setOffs((o) => Object.fromEntries(Object.entries(o).filter(([k]) => Number(k) !== id)));
    setPulled(new Set([...pulled].filter((x) => x !== id)));
    setHistory(history.slice(0, -1));
    solvedOnce.current = false;
  }

  function again() {
    starts.current.clear();
    setOffs({});
    setPulled(new Set());
    setHistory([]);
    setShake(null);
    setFlash(null);
    setHint(null);
    solvedOnce.current = false;
  }

  function help() {
    const free = freeThreads(level, pulled)[0];
    if (!free) return;
    setHint(free.id);
    later(() => setHint((h) => (h === free.id ? null : h)), 2400);
  }

  const w = level.cols * C + PAD * 2;
  const h = level.rows * C + PAD * 2;
  // Threads still on the board, or still leaving it.
  const shown = level.threads.filter((t) => !pulled.has(t.id) || offs[t.id] !== undefined);
  const cleared = solved && Object.keys(offs).length === 0;

  return (
    <>
      <style>{`
        @keyframes salon-shake{0%,100%{transform:translate(0,0)}25%{transform:translate(calc(var(--dx)*-3px),calc(var(--dy)*-3px))}55%{transform:translate(calc(var(--dx)*2px),calc(var(--dy)*2px))}80%{transform:translate(calc(var(--dx)*-1px),calc(var(--dy)*-1px))}}
        @keyframes salon-pulse{0%,100%{opacity:.35}50%{opacity:.9}}
        @media (prefers-reduced-motion:reduce){.salon-shake,.salon-pulse{animation:none!important}}
      `}</style>
      <div className="relative mt-3 overflow-hidden rounded-[1.75rem] p-2 shadow-[0_12px_30px_-18px_rgba(90,70,40,.5)]" style={{ background: P.paper }}>
        <svg viewBox={`0 0 ${w} ${h}`} className="block w-full touch-manipulation select-none" role="group" aria-label={`Pelote : ${left} fils restants`}>
          {shown.map((t) => {
            const sh = shapes.get(t.id)!;
            const off = offs[t.id] ?? 0;
            const body = slice(sh.road, off, off + sh.len);
            if (body.length < 2) return null;
            const tip = body[body.length - 1]!;
            const before = body[body.length - 2]!;
            const ang = (Math.atan2(tip[1] - before[1], tip[0] - before[0]) * 180) / Math.PI;
            const wool = WOOLS[t.tint]!;
            const leaving = pulled.has(t.id);
            const free = !leaving && blocker(level, pulled, t.id) === null;
            const path = pathOf(body);
            return (
              <g
                key={t.id}
                role="button"
                tabIndex={leaving ? -1 : 0}
                aria-label={`Fil ${t.id + 1}`}
                data-thread={t.id}
                data-free={free ? "true" : "false"}
                className={`${leaving ? "pointer-events-none" : "cursor-pointer"} outline-none focus-visible:[&_.halo]:opacity-100`}
                onClick={(e) => pull(t, e.timeStamp)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pull(t, e.timeStamp);
                  }
                }}
              >
                {(flash === t.id || hint === t.id) && <path d={path} fill="none" stroke={hint === t.id ? P.butterD : "#d9776b"} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" className="salon-pulse" style={{ animation: "salon-pulse .7s ease-in-out 2" }} />}
                <g key={shake?.id === t.id ? shake.at : "calm"} className={shake?.id === t.id ? "salon-shake" : undefined} style={shake?.id === t.id ? ({ "--dx": sh.dir[0], "--dy": sh.dir[1], animation: "salon-shake .38s ease-in-out" } as React.CSSProperties) : undefined}>
                  <path d={path} fill="none" stroke={wool.deep} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" opacity=".28" transform="translate(0 2.5)" />
                  <path d={path} fill="none" stroke={wool.body} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
                  <path d={path} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 8" opacity=".65" />
                  <g transform={`translate(${tip[0].toFixed(1)} ${tip[1].toFixed(1)}) rotate(${ang.toFixed(1)})`}>
                    <path d="M-4 -9 L12 0 L-4 9 Z" fill={wool.deep} stroke={wool.deep} strokeWidth="3" strokeLinejoin="round" />
                  </g>
                  <path d={path} fill="none" stroke="transparent" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            );
          })}
        </svg>
        {cleared && (
          <div className="absolute inset-0 grid place-items-center p-4 text-center" style={{ background: "rgba(255,250,240,.88)" }}>
            <div className="flex flex-col items-center gap-2">
              <WoolBall size={72} body={P.sage} deep={P.sageD} />
              <p className={`text-3xl ${SERIF}`} style={{ color: P.sageInk }}>
                Pelote dénouée
              </p>
              <p className="text-sm" style={{ color: P.muted }}>
                Il n’y a plus un seul fil : respire.
              </p>
              <div className="mt-1 flex gap-2">
                <button type="button" className={pill("bg-[#b9cdb0]", "text-[#2f4a33]")} onClick={onNext} autoFocus>
                  Pelote suivante
                </button>
                <button type="button" className={pill("bg-[#c4d9e8]", "text-[#2f4d63]")} onClick={again}>
                  La refaire
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: P.paper, color: P.sageD }} aria-live="polite">
          Fils restants <span className="ml-1 text-xl" style={{ color: P.ink }} data-testid="pelote-left">{left}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={pill("bg-[#c4d9e8]", "text-[#2f4d63]")} disabled={history.length === 0 || cleared} onClick={undo}>
            Annuler
          </button>
          <button type="button" className={pill("bg-[#f5e2a8]", "text-[#6b5416]")} disabled={cleared} onClick={help}>
            Un indice
          </button>
          <button type="button" className={pill("bg-[#f2c9c4]", "text-[#7a3f3a]")} disabled={pulled.size === 0} onClick={again}>
            Recommencer
          </button>
        </div>
      </div>
      <p className="mt-3 text-center text-sm leading-snug" style={{ color: P.muted }}>
        Touche un fil : il file dans le sens de sa flèche si rien ne gêne son bout. Sinon il tremble, et le fil qui le gêne s’éclaire.
      </p>
    </>
  );
}

/** La pelote de laine: a quiet puzzle. Levels follow one another, with no score and no clock. */
export function Pelote() {
  const { n, best } = parse(useSyncExternalStore((cb) => (listeners.add(cb), () => void listeners.delete(cb)), read, () => "1:1"));
  const level = useMemo(() => makeLevel(n), [n]);
  return (
    <div>
      <h1 className={`text-center text-3xl ${SERIF}`} style={{ color: P.blushD }}>
        La pelote de laine
      </h1>
      <div className="mt-2 flex items-center justify-center gap-3 text-sm font-bold" style={{ color: P.muted }}>
        <button type="button" className={`${ring} grid h-11 w-11 place-items-center rounded-full text-lg disabled:opacity-30`} style={{ background: P.paper, border: "1px solid #e0d6bf" }} disabled={n <= 1} onClick={() => save(n - 1, best)} aria-label="Aller à la pelote d’avant">
          ‹
        </button>
        <span data-testid="pelote-level">Pelote {n}</span>
        <button type="button" className={`${ring} grid h-11 w-11 place-items-center rounded-full text-lg disabled:opacity-30`} style={{ background: P.paper, border: "1px solid #e0d6bf" }} disabled={n >= best} onClick={() => save(n + 1, best)} aria-label="Aller à la pelote d’après">
          ›
        </button>
      </div>
      <Board key={n} level={level} onSolved={() => save(n, Math.max(best, n + 1))} onNext={() => save(n + 1, Math.max(best, n + 1))} />
      <svg viewBox="0 0 378 56" className="pointer-events-none mt-3 block w-full" aria-hidden>
        <Plant x={330} y={6} w={32} pot={P.blush} s={0.7} />
        <Plant x={48} y={6} w={30} pot={P.sage} kind="grass" s={0.7} />
      </svg>
    </div>
  );
}
