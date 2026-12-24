"use client";

import { useEffect, useRef, useState } from "react";
import { isSolved, makeFlacons, pour, specOf, type Tubes } from "@/modules/salon/domain/flacons";
import { LevelBar } from "../LevelBar";
import { LIQUIDS, P, SERIF } from "../palette";
import { useLevels } from "../useLevels";

const KEY = "salon-flacons-v1";

/** A pour in progress: the flask leans over the other one (phase 0), the liquid runs (1), the flask straightens up (2). */
interface Pour {
  from: number;
  to: number;
  next: Tubes;
  n: number;
  oldTo: number;
  phase: 0 | 1 | 2;
  /** Where the flask goes (relative to where it stands), the lean, and the stream, all in pixels in the shelves' own frame. */
  dx: number;
  dy: number;
  deg: number;
  sx: number;
  sy: number;
  sh: number;
  color: string;
}
const LEAN = 96;
const T_LEAN = 380;
const T_RUN = 620;
const T_BACK = 380;

/** One level: the tubes on their shelves. Re-mounted (key) whenever the level changes. */
function Shelves({ level, onSolved, onNext, hasNext }: { level: number; onSolved: () => void; onNext: () => void; hasNext: boolean }) {
  const [tubes, setTubes] = useState<Tubes>(() => makeFlacons(level));
  const [sel, setSel] = useState<number | null>(null);
  const [hist, setHist] = useState<Tubes[]>([]);
  const [pouring, setPouring] = useState<Pour | null>(null);
  const stand = useRef<HTMLDivElement>(null);
  const flasks = useRef<(HTMLButtonElement | null)[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);
  const solved = isSolved(tubes);
  const rows = specOf(level).rows;
  const widest = Math.max(...rows);
  const height = rows.length === 1 ? 150 : rows.length === 2 ? 118 : 92;

  /** Plays the pour, then puts the new state in place. */
  function play(from: number, to: number, next: Tubes) {
    const a = flasks.current[from]?.getBoundingClientRect();
    const b = flasks.current[to]?.getBoundingClientRect();
    const frame = stand.current?.getBoundingClientRect();
    const old = tubes[from]!;
    const n = old.length - next[from]!.length;
    const done = () => {
      setTubes(next);
      setPouring(null);
      if (isSolved(next)) onSolved();
    };
    if (!a || !b || !frame || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    const right = b.left + b.width / 2 > a.left + a.width / 2;
    // The rim of the flask sits just above the other one's opening, on the side it leans from.
    const ox = b.left + b.width / 2 + (right ? -7 : 7);
    const oy = b.top - 10;
    const glass = b.height - 7;
    const surface = b.bottom - 2 - (tubes[to]!.length / 4) * glass;
    const color = LIQUIDS[old[old.length - 1]!]!;
    const p: Pour = { from, to, next, n, oldTo: tubes[to]!.length, phase: 0, dx: ox - (a.left + a.width / 2), dy: oy - a.top, deg: right ? LEAN : -LEAN, sx: ox - frame.left, sy: oy - frame.top + 4, sh: Math.max(8, surface - oy - 4), color };
    setHist((h) => [...h, tubes]);
    setSel(null);
    setPouring(p);
    const at = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
    at(T_LEAN, () => setPouring((q) => (q ? { ...q, phase: 1 } : q)));
    at(T_LEAN + T_RUN, () => setPouring((q) => (q ? { ...q, phase: 2 } : q)));
    at(T_LEAN + T_RUN + T_BACK, done);
  }

  function tap(i: number) {
    if (solved || pouring) return;
    if (sel === null) {
      if (tubes[i]!.length > 0) setSel(i);
      return;
    }
    if (sel === i) return setSel(null);
    const next = pour(tubes, sel, i);
    if (next) play(sel, i, next);
    else setSel(tubes[i]!.length > 0 ? i : null);
  }

  const restart = () => {
    if (pouring) return;
    setTubes(makeFlacons(level));
    setHist([]);
    setSel(null);
  };
  const undo = () => {
    const last = hist[hist.length - 1];
    if (!last || pouring) return;
    setTubes(last);
    setHist((h) => h.slice(0, -1));
    setSel(null);
  };

  let k = 0;
  const btn = "min-h-11 rounded-full border-[1.5px] px-4 text-sm font-bold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <>
      <div ref={stand} className="relative mt-3 flex flex-col gap-1.5 rounded-[1.2rem] border-[1.5px] px-1.5 pb-1.5 pt-2.5" style={{ background: P.paper, borderColor: "#e6dcc5" }}>
        {rows.map((n, ri) => (
          <div key={ri} className="grid items-end gap-1 px-1 pt-5" style={{ gridTemplateColumns: `repeat(${widest}, 1fr)`, background: `linear-gradient(180deg, transparent calc(100% - 10px), ${P.wood} calc(100% - 10px))` }}>
            {Array.from({ length: n }, () => {
              const i = k++;
              // While a pour plays, the flask it comes from still has its old layers (the poured ones drain), the other already has the new ones (they fill).
              const t = pouring && i === pouring.to ? pouring.next[i]! : tubes[i]!;
              const leaving = pouring && i === pouring.from ? pouring.n : 0;
              const arriving = pouring && i === pouring.to ? t.length - pouring.oldTo : 0;
              const active = pouring && i === pouring.from;
              return (
                <button
                  key={i}
                  ref={(el) => {
                    flasks.current[i] = el;
                  }}
                  type="button"
                  onClick={() => tap(i)}
                  aria-label={`Flacon ${i + 1}${sel === i ? ", choisi" : ""}`}
                  aria-pressed={sel === i}
                  className="relative w-full max-w-11 justify-self-center focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    transformOrigin: "50% 0",
                    transform: active && pouring.phase < 2 ? `translate(${pouring.dx}px, ${pouring.dy}px) rotate(${pouring.deg}deg)` : sel === i ? "translateY(-18px)" : undefined,
                    transition: `transform ${active ? (pouring.phase === 0 ? T_LEAN : T_BACK) : 180}ms ease-in-out`,
                    zIndex: active ? 20 : undefined,
                    outlineColor: P.sageD,
                  }}
                >
                  <span className="block h-[7px] rounded-t-md border-2 border-b-0" style={{ margin: "0 -3px", background: "#e9f1f5", borderColor: "rgba(109,147,173,.55)" }} />
                  <span
                    className="relative flex flex-col-reverse overflow-hidden rounded-b-[22px] border-2 border-t-0 p-0.5"
                    style={{ height, borderColor: "rgba(109,147,173,.55)", background: "linear-gradient(90deg, rgba(255,255,255,.7), rgba(255,255,255,.25) 40%, rgba(255,255,255,.5))" }}
                  >
                    {t.map((c, j) => {
                      // A layer leaving drains to nothing, one arriving grows from nothing, once the liquid runs.
                      const draining = j >= t.length - leaving;
                      const growing = j >= t.length - arriving;
                      const full = (draining && pouring!.phase >= 1) || (growing && pouring!.phase < 1) ? 0 : 25;
                      return <span key={j} className={`block ${j === 0 ? "rounded-b-[18px]" : ""}`} style={{ height: `${full}%`, background: LIQUIDS[c], boxShadow: "inset 0 1.5px 0 rgba(255,255,255,.7), inset 0 -3px 0 rgba(0,0,0,.08)", transition: draining || growing ? `height ${T_RUN}ms linear` : undefined }} />;
                    })}
                    <span aria-hidden className="pointer-events-none absolute bottom-[18px] left-[5px] top-1.5 w-[5px] rounded-full" style={{ background: "rgba(255,255,255,.7)" }} />
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        {pouring && pouring.phase < 2 && (
          <span aria-hidden className="pointer-events-none absolute z-30 w-1 rounded-full" style={{ left: pouring.sx - 2, top: pouring.sy, height: pouring.sh, background: pouring.color, transformOrigin: "50% 0", transform: pouring.phase === 1 ? "scaleY(1)" : "scaleY(0)", transition: `transform ${T_RUN / 3}ms ease-in` }} />
        )}
      </div>
      <p role="status" className={`mt-3 min-h-7 text-center text-lg ${SERIF}`} style={{ color: P.sageInk }}>
        {solved ? "Chaque couleur a trouvé son flacon 🧪" : ""}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" className={btn} style={{ background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD }} onClick={undo} disabled={hist.length === 0 || solved || !!pouring}>
          Un coup en arrière
        </button>
        <button type="button" className={btn} style={{ background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD }} onClick={restart} disabled={!!pouring}>
          Recommencer
        </button>
        {solved && hasNext && (
          <button type="button" className={btn} style={{ background: P.sky, borderColor: P.skyD, color: P.sageInk, outlineColor: P.sageD }} onClick={onNext}>
            Niveau suivant
          </button>
        )}
      </div>
    </>
  );
}

export function Flacons() {
  const { levels, go, finish } = useLevels(KEY);
  const spec = specOf(levels.cur);
  const total = spec.rows.reduce((a, b) => a + b, 0);
  return (
    <div>
      <h1 className={`text-3xl leading-tight ${SERIF}`} style={{ color: P.sageInk }}>
        Les flacons
      </h1>
      <p className="mt-1 mb-3 text-sm" style={{ color: P.muted }}>
        Touche un flacon, puis un autre : la couche du dessus se verse dessus si c’est la même couleur (ou s’il est vide). Chaque flacon doit finir d’une seule couleur.
      </p>
      <LevelBar level={levels.cur} best={levels.best} onGo={go} />
      <p className="mt-1.5 text-center text-sm" style={{ color: P.muted }}>
        {spec.colors} couleurs · {total} flacons sur {spec.rows.length} étagère{spec.rows.length > 1 ? "s" : ""}
      </p>
      <Shelves key={levels.cur} level={levels.cur} hasNext onSolved={() => finish(levels.cur)} onNext={() => go(levels.cur + 1)} />
    </div>
  );
}
