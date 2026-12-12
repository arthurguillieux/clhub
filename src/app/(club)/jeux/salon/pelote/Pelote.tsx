"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { STEP, blocker, freeIds, headDir, makeLevel, type Level, type Thread } from "@/modules/salon/domain/pelote";
import { Plant, WoolBall } from "../Decor";
import { P, SERIF, WOOLS } from "../palette";

const C = 20; // one cell, in drawing units
const PAD = 10;
const KEY = "salon-pelote";
const RUN_KEY = "salon-pelote-run";

// --- Where the player is: the level, how far they have been, and the threads already out. Kept on this device only
// (no scores in the Salon): a big tangle takes a while, so a reload must not undo it.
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
function saveRun(n: number, ids: number[]) {
  try {
    if (ids.length) localStorage.setItem(RUN_KEY, `${n}:${ids.join(",")}`);
    else localStorage.removeItem(RUN_KEY);
  } catch {
    /* same */
  }
}
function loadRun(n: number, threads: number): number[] {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return [];
    const [lv, list] = raw.split(":");
    if (Number.parseInt(lv ?? "", 10) !== n) return [];
    const ids = (list ?? "").split(",").map((x) => Number.parseInt(x, 10)).filter((x) => Number.isInteger(x) && x >= 0 && x < threads);
    const kept = [...new Set(ids)];
    return kept.length < threads ? kept : [];
  } catch {
    return [];
  }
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

const pathOf = (poly: Pt[]) => poly.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

/** A thread's body in drawing units, its road out of the board, and how it looks while still. */
function shape(level: Level, t: Thread) {
  const pts = t.cells.map(centre);
  const head = pts[pts.length - 1]!;
  const d = STEP[headDir(t)];
  const len = lengthOf(pts);
  const reach = Math.max(level.cols, level.rows) * C + len + 2 * C;
  const road: Pt[] = [...pts, [head[0] + d[0] * reach, head[1] + d[1] * reach]];
  const before = pts[pts.length - 2]!;
  return { road, len, reach, dir: d, still: pathOf(pts), tip: head, ang: (Math.atan2(head[1] - before[1], head[0] - before[0]) * 180) / Math.PI };
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6f8c68]";
const pill = (bg: string, fg: string) => `${ring} min-h-11 rounded-full px-4 text-sm font-bold transition active:translate-y-px disabled:opacity-40 ${bg} ${fg}`;

interface ThreadProps {
  id: number;
  path: string;
  tipX: number;
  tipY: number;
  ang: number;
  tint: number;
  leaving: boolean;
  free: boolean;
  flashed: boolean;
  hinted: boolean;
  shakeAt: number | null;
  dx: number;
  dy: number;
  onPull: (id: number, at: number) => void;
}

/** One thread. Memoised: of hundreds, only the ones that change are drawn again. */
const ThreadView = memo(function ThreadView({ id, path, tipX, tipY, ang, tint, leaving, free, flashed, hinted, shakeAt, dx, dy, onPull }: ThreadProps) {
  const wool = WOOLS[tint]!;
  return (
    <g
      role="button"
      tabIndex={leaving ? -1 : 0}
      aria-label={`Fil ${id + 1}`}
      data-thread={id}
      data-free={free ? "true" : "false"}
      className={`${leaving ? "pointer-events-none" : "cursor-pointer"} outline-none`}
      onClick={(e) => onPull(id, e.timeStamp)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPull(id, e.timeStamp);
        }
      }}
    >
      {(flashed || hinted) && <path d={path} fill="none" stroke={hinted ? P.butterD : "#d9776b"} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "salon-pulse .7s ease-in-out 3" }} />}
      <g key={shakeAt ?? "calm"} style={shakeAt !== null ? ({ "--dx": dx, "--dy": dy, animation: "salon-shake .38s ease-in-out" } as React.CSSProperties) : undefined}>
        <path d={path} fill="none" stroke={wool.deep} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" opacity=".3" transform="translate(0 1.2)" />
        <path d={path} fill="none" stroke={wool.body} strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-1.6 -4.6 L6.4 0 L-1.6 4.6 Z" transform={`translate(${tipX.toFixed(1)} ${tipY.toFixed(1)}) rotate(${ang.toFixed(1)})`} fill={wool.deep} stroke={wool.deep} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={path} fill="none" stroke="transparent" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
});

function Board({ level, onSolved, onNext }: { level: Level; onSolved: () => void; onNext: () => void }) {
  const [history, setHistory] = useState<number[]>(() => loadRun(level.n, level.threads.length));
  const [offs, setOffs] = useState<Record<number, number>>({});
  const [shake, setShake] = useState<{ id: number; at: number } | null>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [pitch, setPitch] = useState(18);
  const starts = useRef(new Map<number, { t0: number; dur: number; reach: number }>());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const solvedOnce = useRef(false);
  const view = useRef<HTMLDivElement>(null);
  const shapes = useMemo(() => new Map(level.threads.map((t) => [t.id, shape(level, t)])), [level]);
  const pulled = useMemo<ReadonlySet<number>>(() => new Set(history), [history]);
  const free = useMemo(() => freeIds(level, pulled), [level, pulled]);
  const live = useRef({ pulled, history });
  useEffect(() => {
    live.current = { pulled, history };
  });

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
      saveRun(level.n, []);
      onSolved();
    }
  }, [solved, onSolved, level.n]);

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const pull = useCallback(
    (id: number, now: number) => {
      const { pulled: gone, history: past } = live.current;
      if (gone.has(id)) return;
      const b = blocker(level, gone, id);
      if (b) {
        setShake({ id, at: now });
        setFlash(b.id);
        timers.current.push(setTimeout(() => setFlash((f) => (f === b.id ? null : f)), 1200));
        return;
      }
      const sh = shapes.get(id)!;
      starts.current.set(id, { t0: now, dur: 260 + sh.reach * 0.7, reach: sh.reach });
      const next = [...past, id];
      saveRun(level.n, next);
      setOffs((o) => ({ ...o, [id]: 0 }));
      setHistory(next);
      setHint(null);
    },
    [level, shapes],
  );

  function undo() {
    const id = history[history.length - 1];
    if (id === undefined) return;
    starts.current.delete(id);
    setOffs((o) => Object.fromEntries(Object.entries(o).filter(([k]) => Number(k) !== id)));
    const next = history.slice(0, -1);
    saveRun(level.n, next);
    setHistory(next);
    solvedOnce.current = false;
  }

  function again() {
    starts.current.clear();
    saveRun(level.n, []);
    setOffs({});
    setHistory([]);
    setShake(null);
    setFlash(null);
    setHint(null);
    solvedOnce.current = false;
  }

  function help() {
    const id = level.threads.find((t) => free.has(t.id) && !pulled.has(t.id))?.id;
    if (id === undefined) return;
    setHint(id);
    later(() => setHint((h) => (h === id ? null : h)), 3000);
    view.current?.querySelector(`[data-thread="${id}"]`)?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
  }

  function fit(from: HTMLElement) {
    const w = from.closest("[data-board]")?.querySelector<HTMLElement>("[data-testid=pelote-view]")?.clientWidth;
    if (w) setPitch(Math.max(6, Math.floor(w / (level.cols + (2 * PAD) / C))));
  }

  const w = level.cols * C + PAD * 2;
  const h = level.rows * C + PAD * 2;
  const cleared = solved && Object.keys(offs).length === 0;
  const zoom = pitch / C;

  return (
    <>
      <style>{`
        @keyframes salon-shake{0%,100%{transform:translate(0,0)}25%{transform:translate(calc(var(--dx)*-3px),calc(var(--dy)*-3px))}55%{transform:translate(calc(var(--dx)*2px),calc(var(--dy)*2px))}80%{transform:translate(calc(var(--dx)*-1px),calc(var(--dy)*-1px))}}
        @keyframes salon-pulse{0%,100%{opacity:.3}50%{opacity:.95}}
        @media (prefers-reduced-motion:reduce){[data-thread] *{animation:none!important}}
      `}</style>
      <div data-board className="relative mt-3 overflow-hidden rounded-[1.75rem] shadow-[0_12px_30px_-18px_rgba(90,70,40,.5)]" style={{ background: P.paper }}>
        <div ref={view} className="max-h-[68vh] overflow-auto overscroll-contain p-1" data-testid="pelote-view" style={{ touchAction: "pan-x pan-y" }}>
          <svg viewBox={`0 0 ${w} ${h}`} width={w * zoom} height={h * zoom} className="mx-auto block max-w-none select-none" role="group" aria-label={`Pelote : ${left} fils restants`}>
            {level.threads.map((t) => {
              const done = pulled.has(t.id);
              const off = offs[t.id];
              if (done && off === undefined) return null;
              const sh = shapes.get(t.id)!;
              let path = sh.still;
              let tip = sh.tip;
              let ang = sh.ang;
              if (off !== undefined && off > 0) {
                const body = slice(sh.road, off, off + sh.len);
                if (body.length < 2) return null;
                path = pathOf(body);
                tip = body[body.length - 1]!;
                const before = body[body.length - 2]!;
                ang = (Math.atan2(tip[1] - before[1], tip[0] - before[0]) * 180) / Math.PI;
              }
              return (
                <ThreadView
                  key={t.id}
                  id={t.id}
                  path={path}
                  tipX={tip[0]}
                  tipY={tip[1]}
                  ang={ang}
                  tint={t.tint}
                  leaving={done}
                  free={!done && free.has(t.id)}
                  flashed={flash === t.id}
                  hinted={hint === t.id}
                  shakeAt={shake?.id === t.id ? shake.at : null}
                  dx={sh.dir[0]}
                  dy={sh.dir[1]}
                  onPull={pull}
                />
              );
            })}
          </svg>
        </div>
        <div className="absolute right-2 top-2 flex flex-col gap-1.5" aria-label="Zoom" role="group">
          {(
            [
              ["+", "Zoomer", () => setPitch((p) => Math.min(44, Math.round(p * 1.25)))],
              ["−", "Dézoomer", () => setPitch((p) => Math.max(6, Math.round(p / 1.25)))],
              ["⤢", "Tout voir", (el: HTMLElement) => fit(el)],
            ] as const
          ).map(([label, name, run]) => (
            <button key={name} type="button" aria-label={name} onClick={(e) => run(e.currentTarget)} className={`${ring} grid h-11 w-11 place-items-center rounded-full text-lg font-bold shadow-md`} style={{ background: "rgba(255,250,240,.92)", border: "1px solid #e0d6bf", color: P.sageInk }}>
              {label}
            </button>
          ))}
        </div>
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
        <p className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: P.paper, color: P.sageD }}>
          Fils restants{" "}
          <span className="ml-1 text-xl" style={{ color: P.ink }} data-testid="pelote-left">
            {left}
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={pill("bg-[#c4d9e8]", "text-[#2f4d63]")} disabled={history.length === 0 || cleared} onClick={undo}>
            Annuler
          </button>
          <button type="button" className={pill("bg-[#f5e2a8]", "text-[#6b5416]")} disabled={cleared} onClick={help}>
            Un indice
          </button>
          <button type="button" className={pill("bg-[#f2c9c4]", "text-[#7a3f3a]")} disabled={history.length === 0} onClick={again}>
            Recommencer
          </button>
        </div>
      </div>
      <p className="mt-3 text-center text-sm leading-snug" style={{ color: P.muted }}>
        Touche un fil : il file dans le sens de sa flèche si rien ne gêne son bout. Sinon il tremble, et le fil qui le gêne s’éclaire. Fais glisser pour te déplacer, zoome avec les boutons.
      </p>
    </>
  );
}

const subscribeNever = () => () => {};

/** La pelote de laine: a quiet puzzle. Levels follow one another, with no score and no clock. */
export function Pelote() {
  const { n, best } = parse(useSyncExternalStore((cb) => (listeners.add(cb), () => void listeners.delete(cb)), read, () => "1:1"));
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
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
      {hydrated ? (
        <Board key={n} level={level} onSolved={() => save(n, Math.max(best, n + 1))} onNext={() => save(n + 1, Math.max(best, n + 1))} />
      ) : (
        <div className="mt-3 h-[60vh] rounded-[1.75rem]" style={{ background: P.paper }} aria-hidden />
      )}
      <svg viewBox="0 0 378 56" className="pointer-events-none mt-3 block w-full" aria-hidden>
        <Plant x={330} y={6} w={32} pot={P.blush} s={0.7} />
        <Plant x={48} y={6} w={30} pot={P.sage} kind="grass" s={0.7} />
      </svg>
    </div>
  );
}
