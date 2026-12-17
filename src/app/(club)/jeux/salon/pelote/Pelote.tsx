"use client";

import { memo, useCallback, type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { STEP, headDir, makeLevel, type Cell, type Level } from "@/modules/salon/domain/pelote";
import { EMPTY, firstUnsolved, goTo, isDone, markDone, parseProgress, reopen, serialize, withRun, type Progress } from "@/modules/salon/domain/peloteProgress";
import { leaving, probe, remaining, replay, start } from "@/modules/salon/domain/peloteSlide";
import { Plant, WoolBall } from "../Decor";
import { P, SERIF, WOOLS } from "../palette";

const C = 20; // one cell, in drawing units
const PAD = 10;
const KEY = "salon-pelote-v2";

// --- Where the player is, kept on this device only (no scores in the Salon): which pelote is open, which ones are
// untangled (they stay so until the player redoes them), and the game in progress on the others.
const listeners = new Set<() => void>();
const EMPTY_RAW = serialize(EMPTY);
function snapshot(): string {
  try {
    return localStorage.getItem(KEY) ?? serialize(parseProgress(null, { pos: localStorage.getItem("salon-pelote"), run: localStorage.getItem("salon-pelote-run") }));
  } catch {
    return EMPTY_RAW;
  }
}
function update(change: (p: Progress) => Progress) {
  const next = change(parseProgress(snapshot()));
  try {
    localStorage.setItem(KEY, serialize(next));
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

const pathOf = (poly: Pt[]) => poly.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

interface Shape {
  still: string;
  tip: Pt;
  ang: number;
  dir: Cell;
  len: number;
  pts: Pt[];
}
const shapes = new WeakMap<readonly Cell[], Shape>();
/** How a thread looks where it lies. Cached by its cells: a thread that does not move is not computed again. */
function shapeOf(cells: readonly Cell[]): Shape {
  let sh = shapes.get(cells);
  if (!sh) {
    const pts = cells.map(centre);
    const head = pts[pts.length - 1]!;
    const before = pts[pts.length - 2]!;
    sh = { pts, still: pathOf(pts), tip: head, len: lengthOf(pts), dir: STEP[headDir({ id: 0, cells: cells as Cell[], tint: 0 })], ang: (Math.atan2(head[1] - before[1], head[0] - before[0]) * 180) / Math.PI };
    shapes.set(cells, sh);
  }
  return sh;
}

/** The line a thread follows: its body, then straight on for `reach`. */
function roadFrom(sh: Shape, reach: number): Pt[] {
  const head = sh.pts[sh.pts.length - 1]!;
  return [...sh.pts, [head[0] + sh.dir[0] * reach, head[1] + sh.dir[1] * reach]];
}

interface Motion {
  t0: number;
  dur: number;
  reach: number;
  out: boolean;
  road: Pt[];
  len: number;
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
  hinted: boolean;
  shakeAt: number | null;
  dx: number;
  dy: number;
  onPull: (id: number, at: number) => void;
}

/** One thread. Memoised: of hundreds, only the ones that change are drawn again. */
const ThreadView = memo(function ThreadView({ id, path, tipX, tipY, ang, tint, leaving, free, hinted, shakeAt, dx, dy, onPull }: ThreadProps) {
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
      {hinted && <path d={path} fill="none" stroke={P.butterD} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "salon-pulse .7s ease-in-out 3" }} />}
      <g key={shakeAt ?? "calm"} style={shakeAt !== null ? ({ "--dx": dx, "--dy": dy, animation: "salon-shake .38s ease-in-out" } as React.CSSProperties) : undefined}>
        <path d={path} fill="none" stroke={wool.deep} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" opacity=".3" transform="translate(0 1.2)" />
        <path d={path} fill="none" stroke={wool.body} strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-1.6 -4.6 L6.4 0 L-1.6 4.6 Z" transform={`translate(${tipX.toFixed(1)} ${tipY.toFixed(1)}) rotate(${ang.toFixed(1)})`} fill={wool.deep} stroke={wool.deep} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={path} fill="none" stroke="transparent" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
});

interface BoardProps {
  level: Level;
  nav: ReactNode;
  title: (left: number) => ReactNode;
  /** The game in progress that was kept for this pelote. */
  initial: number[];
  /** This pelote is untangled, and stays so until the player redoes it. */
  done: boolean;
  onRun: (ids: number[]) => void;
  onSolved: () => void;
  onNext: () => void;
  onReopen: () => void;
}

function Board({ level, nav, title, initial, done, onRun, onSolved, onNext, onReopen }: BoardProps) {
  const [history, setHistory] = useState<number[]>(() => {
    const kept = initial.filter((x) => x < level.threads.length);
    return done || remaining(replay(level, kept)) === 0 ? [] : kept;
  });
  const [redo, setRedo] = useState(false);
  const finished = done && !redo;
  const [offs, setOffs] = useState<Record<number, { off: number; road: Pt[]; len: number }>>({});
  const [shake, setShake] = useState<{ id: number; at: number } | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  // « Recommencer » asks first: a press by mistake would tangle everything again.
  const [asked, setAsked] = useState(false);
  const [pitch, setPitch] = useState(18);
  const starts = useRef(new Map<number, Motion>());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const solvedOnce = useRef(false);
  const view = useRef<HTMLDivElement>(null);
  const play = useMemo(() => (finished ? { ...start(level), gone: level.threads.map(() => true) } : replay(level, history)), [level, history, finished]);
  const out = useMemo(() => leaving(level, play), [level, play]);
  const live = useRef({ play, history });
  useEffect(() => {
    live.current = { play, history };
  });

  // One loop for the whole board: it only moves the threads that are on their way.
  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      if (starts.current.size) {
        const next: Record<number, { off: number; road: Pt[]; len: number }> = {};
        for (const [id, m] of starts.current) {
          const k = Math.min(1, (now - m.t0) / m.dur);
          if (k >= 1) starts.current.delete(id);
          else next[id] = { off: m.reach * (m.out ? k * k : 1 - (1 - k) * (1 - k)), road: m.road, len: m.len };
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

  const left = remaining(play);
  const solved = left === 0;
  useEffect(() => {
    if (solved && !finished && !solvedOnce.current) {
      solvedOnce.current = true;
      onSolved();
    }
  }, [solved, finished, onSolved]);

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  /** Pulls a thread: it leaves if its road is clear, otherwise it goes up to what stops it (or trembles if it touches it already). */
  const pull = useCallback(
    (id: number, now: number) => {
      const { play: cur, history: past } = live.current;
      const p = probe(level, cur, id);
      if (p.kind !== "exit") {
        setShake({ id, at: now }); // it only trembles: finding what holds it back is the puzzle
        return;
      }
      const sh = shapeOf(cur.cells[id]!);
      const reach = Math.max(level.cols, level.rows) * C + sh.len + 2 * C;
      starts.current.set(id, { t0: now, dur: 260 + reach * 0.7, reach, out: true, road: roadFrom(sh, reach), len: sh.len });
      const next = [...past, id];
      onRun(next);
      setOffs((o) => ({ ...o, [id]: { off: 0, road: roadFrom(sh, reach), len: sh.len } }));
      setHistory(next);
      setHint(null);
    },
    [level, onRun],
  );

  function undo() {
    const id = history[history.length - 1];
    if (id === undefined) return;
    starts.current.delete(id);
    setOffs((o) => Object.fromEntries(Object.entries(o).filter(([k]) => Number(k) !== id)));
    const next = history.slice(0, -1);
    onRun(next);
    setHistory(next);
    solvedOnce.current = false;
  }

  function again() {
    starts.current.clear();
    onRun([]);
    setOffs({});
    setHistory([]);
    setShake(null);
    setHint(null);
    solvedOnce.current = false;
  }

  /** "La refaire": the pelote is not done any more, and starts again. */
  function redoIt() {
    setRedo(true);
    onReopen();
    again();
  }

  /** The hint lights a thread that can leave. */
  function help() {
    const id = level.threads.find((t) => out.has(t.id))?.id;
    if (id === undefined) return;
    setHint(id);
    later(() => setHint((h) => (h === id ? null : h)), 3000);
    view.current?.querySelector(`[data-thread="${id}"]`)?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
  }

  function zoomWith(name: "Zoomer" | "Dézoomer" | "Tout voir") {
    if (name === "Tout voir") fit();
    else if (name === "Zoomer") setPitch((p) => Math.min(44, Math.round(p * 1.25)));
    else setPitch((p) => Math.max(6, Math.round(p / 1.25)));
  }

  /** "Tout voir": the whole pelote fits the visible area, in width and in height (the toolbar sits beside the board, not inside it). */
  function fit() {
    const box = view.current;
    if (!box) return;
    const room = 8; // the area's own padding
    const byWidth = (box.clientWidth - room) / (level.cols + (2 * PAD) / C);
    const byHeight = (box.clientHeight - room) / (level.rows + (2 * PAD) / C);
    setPitch(Math.min(44, Math.max(6, Math.floor(Math.min(byWidth, byHeight)))));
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
      {title(left)}
      <div className="mt-2 flex items-center justify-between gap-2">
        {nav}
            <div className="flex gap-1.5" aria-label="Zoom" role="group">
              {(
                [
                  ["+", "Zoomer"],
                  ["−", "Dézoomer"],
                  ["⤢", "Tout voir"],
                ] as const
              ).map(([label, name]) => (
                <button key={name} type="button" aria-label={name} onClick={() => zoomWith(name)} className={`${ring} grid h-11 w-11 place-items-center rounded-full text-lg font-bold`} style={{ background: "rgba(255,250,240,.92)", border: "1px solid #e0d6bf", color: P.sageInk }}>
                  {label}
                </button>
              ))}
            </div>
      </div>
      <div data-board className="relative mt-2 overflow-hidden rounded-[1.75rem] shadow-[0_12px_30px_-18px_rgba(90,70,40,.5)]" style={{ background: P.paper }}>
        <div ref={view} className="h-[calc(100dvh-27rem)] min-h-[15rem] overflow-auto overscroll-contain p-1" data-testid="pelote-view" style={{ touchAction: "pan-x pan-y" }}>
          <svg viewBox={`0 0 ${w} ${h}`} width={w * zoom} height={h * zoom} className="mx-auto block max-w-none select-none" role="group" aria-label={`Pelote : ${left} fils restants`}>
            {level.threads.map((t) => {
              const done = play.gone[t.id]!;
              const anim = offs[t.id];
              if (done && anim === undefined) return null;
              const sh = shapeOf(play.cells[t.id]!);
              let path = sh.still;
              let tip = sh.tip;
              let ang = sh.ang;
              if (anim !== undefined && anim.off > 0) {
                const body = slice(anim.road, anim.off, anim.off + anim.len);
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
                  free={!done && out.has(t.id)}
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
                <button type="button" className={pill("bg-[#c4d9e8]", "text-[#2f4d63]")} onClick={redoIt}>
                  La refaire
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {asked ? (
        <div role="group" aria-label="Recommencer la pelote" className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <p className="w-full text-center text-sm font-bold" style={{ color: P.muted }}>
            Recommencer cette pelote depuis le début ?
          </p>
          <button
            type="button"
            className={`${pill("bg-[#f2c9c4]", "text-[#7a3f3a]")} px-4`}
            onClick={() => {
              setAsked(false);
              again();
            }}
          >
            Oui, recommencer
          </button>
          <button type="button" className={`${pill("bg-[#c4d9e8]", "text-[#2f4d63]")} px-4`} onClick={() => setAsked(false)}>
            Continuer
          </button>
        </div>
      ) : (
      <div className="mt-2 grid grid-cols-3 gap-2">
        <button type="button" className={`${pill("bg-[#c4d9e8]", "text-[#2f4d63]")} px-2`} disabled={history.length === 0 || cleared} onClick={undo}>
          Annuler
        </button>
        <button type="button" className={`${pill("bg-[#f5e2a8]", "text-[#6b5416]")} px-2`} disabled={cleared} onClick={help}>
          Un indice
        </button>
        <button type="button" className={`${pill("bg-[#f2c9c4]", "text-[#7a3f3a]")} px-2`} disabled={history.length === 0} onClick={() => setAsked(true)}>
          Recommencer
        </button>
      </div>
      )}
      <p className="mt-2 hidden text-center text-sm leading-snug sm:block" style={{ color: P.muted }}>
        Touche un fil : il file dans le sens de sa flèche si rien ne gêne son bout. Sinon il tremble : c’est à toi de trouver ce qui le retient. Fais glisser pour te déplacer, zoome avec les boutons.
      </p>
    </>
  );
}

const subscribeNever = () => () => {};
const subscribe = (cb: () => void) => (listeners.add(cb), () => void listeners.delete(cb));

/** The list of pelotes: the ones done, the one open, and a button straight to the first one not done. */
function Picker({ progress, onPick, onClose }: { progress: Progress; onPick: (n: number) => void; onClose: () => void }) {
  const next = firstUnsolved(progress);
  const [shown, setShown] = useState(() => Math.max(30, next + 12));
  return (
    <div className="absolute inset-0 z-10 flex flex-col gap-3 rounded-[1.75rem] p-3" style={{ background: "rgba(255,250,240,.97)", border: "1px solid #e0d6bf" }} role="dialog" aria-label="Choisir une pelote">
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xl ${SERIF}`} style={{ color: P.sageInk }}>
          Choisir une pelote
        </p>
        <button type="button" className={pill("bg-[#c4d9e8]", "text-[#2f4d63]")} onClick={onClose}>
          Fermer
        </button>
      </div>
      <button type="button" className={pill("bg-[#b9cdb0]", "text-[#2f4a33]")} onClick={() => onPick(next)}>
        Aller à la prochaine à faire : la {next}
      </button>
      <div className="grid min-h-0 flex-1 grid-cols-6 content-start gap-1.5 overflow-auto" data-testid="pelote-picker">
        {Array.from({ length: shown }, (_, i) => i + 1).map((n) => {
          const isCur = n === progress.cur;
          const ok = isDone(progress, n);
          return (
            <button
              key={n}
              type="button"
              aria-label={`Pelote ${n}${ok ? ", dénouée" : n in progress.runs ? ", commencée" : ""}`}
              aria-current={isCur ? "true" : undefined}
              onClick={() => onPick(n)}
              className={`${ring} grid h-11 place-items-center rounded-full text-sm font-bold`}
              style={{ background: ok ? "#c9dcc0" : n === next ? "#f5e2a8" : P.paper, border: isCur ? `2px solid ${P.sageD}` : "1px solid #e0d6bf", color: ok ? P.sageInk : P.ink }}
            >
              {ok ? "✓" : n}
              {n in progress.runs && !ok && <span className="sr-only"> commencée</span>}
            </button>
          );
        })}
        <button type="button" className={`${pill("bg-[#f5e2a8]", "text-[#6b5416]")} col-span-6`} onClick={() => setShown((c) => c + 24)}>
          Voir plus de pelotes
        </button>
      </div>
    </div>
  );
}

/** La pelote de laine: a quiet puzzle. Pelotes follow one another, with no score and no clock. */
export function Pelote() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => EMPTY_RAW);
  const progress = useMemo(() => parseProgress(raw), [raw]);
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const [picking, setPicking] = useState(false);
  const n = progress.cur;
  const level = useMemo(() => makeLevel(n), [n]);
  const next = firstUnsolved(progress);
  const onRun = useCallback((ids: number[]) => update((p) => withRun(p, n, ids)), [n]);
  const onSolved = useCallback(() => update((p) => markDone(p, n)), [n]);
  const onReopen = useCallback(() => update((p) => reopen(p, n)), [n]);
  const onNext = useCallback(() => update((p) => goTo(markDone(p, n), firstUnsolved(markDone(p, n)))), [n]);
  const arrow = `${ring} grid h-11 w-11 place-items-center rounded-full text-lg disabled:opacity-30`;
  const nav = (
    <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: P.muted }}>
      <button type="button" className={arrow} style={{ background: P.paper, border: "1px solid #e0d6bf" }} disabled={n <= 1} onClick={() => update((p) => goTo(p, n - 1))} aria-label="Aller à la pelote d’avant">
        ‹
      </button>
      <button type="button" className={`${ring} min-h-11 min-w-[5.5rem] rounded-full px-2 text-center`} style={{ background: P.paper, border: "1px solid #e0d6bf" }} onClick={() => setPicking(true)} aria-label="Choisir une pelote" aria-haspopup="dialog">
        <span data-testid="pelote-level">Pelote {n}</span>
      </button>
      <button type="button" className={arrow} style={{ background: P.paper, border: "1px solid #e0d6bf" }} onClick={() => update((p) => goTo(p, n + 1))} aria-label="Aller à la pelote d’après">
        ›
      </button>
    </div>
  );
  const title = (left: number | null) => (
    <div className="flex items-center justify-between gap-2">
      <h1 className={`text-xl ${SERIF}`} style={{ color: P.blushD }}>
        La pelote de laine
      </h1>
      <p className="rounded-full px-3 py-1 text-sm font-bold" style={{ background: P.paper, color: P.sageD }}>
        <span data-testid="pelote-left" style={{ color: P.ink }}>
          {left ?? ""}
        </span>{" "}
        fils
      </p>
    </div>
  );
  return (
    <div className="relative">
      {hydrated ? (
        <Board key={n} level={level} nav={nav} title={title} initial={progress.runs[n] ?? []} done={isDone(progress, n)} onRun={onRun} onSolved={onSolved} onNext={onNext} onReopen={onReopen} />
      ) : (
        <>
          {title(null)}
          <div className="mt-2">{nav}</div>
          <div className="mt-2 h-[calc(100dvh-27rem)] min-h-[15rem] rounded-[1.75rem]" style={{ background: P.paper }} aria-hidden />
        </>
      )}
      {picking && (
        <Picker
          progress={progress}
          onPick={(k) => {
            update((p) => goTo(p, k));
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
      <p className="sr-only">{next > 1 ? `La prochaine pelote à faire est la ${next}.` : ""}</p>
      <svg viewBox="0 0 378 56" className="pointer-events-none mt-2 hidden w-full sm:block" aria-hidden>
        <Plant x={330} y={6} w={32} pot={P.blush} s={0.7} />
        <Plant x={48} y={6} w={30} pot={P.sage} kind="grass" s={0.7} />
      </svg>
    </div>
  );
}
