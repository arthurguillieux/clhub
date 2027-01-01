"use client";

import { useEffect, useRef, useState } from "react";
import { CAP, isSolved, makeFlacons, pour, poursToTakeBack, solve, specOf, type Move, type Tubes } from "@/modules/salon/domain/flacons";
import { LevelBar } from "../LevelBar";
import { LIQUIDS, P, SERIF } from "../palette";
import { StartOver } from "../StartOver";
import { useLevels } from "../useLevels";
import { Sign, useSigns } from "./Sign";
import { useNudges } from "./useNudges";

const KEY = "salon-flacons-v1";

/**
 * A pour, from the moment it is asked for: it waits while another one uses one of its two flasks, then the flask leans
 * over the other one, the liquid runs, and the flask straightens up.
 */
interface Pour {
  id: number;
  from: number;
  to: number;
  n: number;
  phase: "waits" | "leans" | "runs" | "back";
  /** Where the flask goes (relative to where it stands), the lean, and the stream, all in pixels in the shelves' own frame. */
  dx: number;
  dy: number;
  deg: number;
  sx: number;
  sy: number;
  sh: number;
  color: string;
  /** Quicker when others are waiting behind it. */
  pace: number;
}
/** What the shelves show: the layers of the pours that are over, and those still to be played. */
interface View {
  tubes: Tubes;
  pours: Pour[];
}
const LEAN = 96;
const T_LEAN = 380;
const T_RUN = 620;
const T_BACK = 380;
const HURRIED = 0.6;

const moved = (t: Tubes, p: Pour): Tubes => t.map((x, i) => (i === p.from ? x.slice(0, x.length - p.n) : i === p.to ? [...x, ...t[p.from]!.slice(-p.n)] : x));
const uses = (p: Pour, i: number) => p.from === i || p.to === i;

/** The game itself is always ahead: `tubes` changes as soon as one touches, and the pours are played after it, several at a time when they have nothing in common. */
function usePours(start: Tubes, onEmptyHands: (t: Tubes) => void) {
  const [view, setView] = useState<View>({ tubes: start, pours: [] });
  const live = useRef(view);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const stand = useRef<HTMLDivElement>(null);
  const flasks = useRef<(HTMLButtonElement | null)[]>([]);
  const last = useRef(0);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const show = (next: View) => {
    live.current = next;
    setView(next);
  };
  const after = (ms: number, f: () => void) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      f();
    }, ms);
    timers.current.add(id);
  };
  const change = (id: number, set: Partial<Pour>) => show({ ...live.current, pours: live.current.pours.map((p) => (p.id === id ? { ...p, ...set } : p)) });

  /** Where the flask goes and where the liquid runs: measured where they stand, however they are moved at this moment. */
  function paths(p: Pour): Partial<Pour> {
    const a = flasks.current[p.from]!;
    const b = flasks.current[p.to]!;
    const { tubes } = live.current;
    const [ax, bx] = [a.offsetLeft + a.offsetWidth / 2, b.offsetLeft + b.offsetWidth / 2];
    const right = bx > ax;
    // The rim of the flask sits just above the other one's opening, on the side it leans from.
    const ox = bx + (right ? -7 : 7);
    const oy = b.offsetTop - 10;
    const surface = b.offsetTop + b.offsetHeight - 2 - (tubes[p.to]!.length / CAP) * (b.offsetHeight - 7);
    const old = tubes[p.from]!;
    return { dx: ox - ax, dy: oy - a.offsetTop, deg: right ? LEAN : -LEAN, sx: ox, sy: oy + 4, sh: Math.max(8, surface - oy - 4), color: LIQUIDS[old[old.length - 1]!]! };
  }
  /** Starts every pour that no earlier one holds back. */
  function begin() {
    const { pours } = live.current;
    pours.forEach((p, i) => {
      if (p.phase !== "waits" || pours.slice(0, i).some((q) => uses(q, p.from) || uses(q, p.to))) return;
      const pace = pours.length > i + 1 ? HURRIED : 1;
      change(p.id, { ...paths(p), pace, phase: "leans" });
      after(T_LEAN * pace, () => change(p.id, { phase: "runs" }));
      after((T_LEAN + T_RUN) * pace, () => change(p.id, { phase: "back" }));
      after((T_LEAN + T_RUN + T_BACK) * pace, () => {
        const { tubes, pours: all } = live.current;
        const next = { tubes: moved(tubes, p), pours: all.filter((q) => q.id !== p.id) };
        show(next);
        if (next.pours.length === 0) onEmptyHands(next.tubes);
        else begin();
      });
    });
  }

  return {
    view,
    stand,
    flasks,
    /** One more pour to play. */
    add(from: number, to: number, n: number) {
      const p: Pour = { id: ++last.current, from, to, n, phase: "waits", dx: 0, dy: 0, deg: 0, sx: 0, sy: 0, sh: 0, color: "", pace: 1 };
      const { tubes, pours } = live.current;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        show({ tubes: moved(tubes, p), pours });
        return onEmptyHands(live.current.tubes);
      }
      show({ tubes, pours: [...pours, p] });
      begin();
    },
    /** Straight to this, whatever was being poured. */
    settle(tubes: Tubes) {
      timers.current.forEach(clearTimeout);
      timers.current.clear();
      show({ tubes, pours: [] });
    },
  };
}

/** One level: the tubes on their shelves. Re-mounted (key) whenever the level changes. */
function Shelves({ level, onSolved, onNext, hasNext }: { level: number; onSolved: () => void; onNext: () => void; hasNext: boolean }) {
  const [tubes, setTubes] = useState<Tubes>(() => makeFlacons(level));
  const [sel, setSel] = useState<number | null>(null);
  const [hist, setHist] = useState<Tubes[]>([]);
  /** The nudge: the flask to pour onto, or how many pours to take back first. */
  const [nudge, setNudge] = useState<{ to: number } | { back: number } | null>(null);
  /** The way out that was found, so that one nudge after the other leads to the end. */
  const way = useRef(new Map<string, Move>());
  const nudges = useNudges(level);
  const [signs, toggleSigns] = useSigns();
  const { view, stand, flasks, add, settle } = usePours(tubes, (t) => {
    if (!isSolved(t)) return;
    nudges.giveBack();
    onSolved();
  });
  const solved = isSolved(view.tubes) && view.pours.length === 0;
  const over = isSolved(tubes);
  const rows = specOf(level).rows;
  const widest = Math.max(...rows);
  const height = rows.length === 1 ? 150 : rows.length === 2 ? 118 : 92;

  function tap(i: number) {
    if (over) return;
    setNudge(null);
    if (sel === null) {
      if (tubes[i]!.length > 0) setSel(i);
      return;
    }
    if (sel === i) return setSel(null);
    const next = pour(tubes, sel, i);
    if (!next) return setSel(tubes[i]!.length > 0 ? i : null);
    setHist((h) => [...h, tubes]);
    setTubes(next);
    setSel(null);
    add(sel, i, tubes[sel]!.length - next[sel]!.length);
  }

  const takeBack = (pours: number) => {
    const t = pours > 0 ? hist[hist.length - pours] : undefined;
    if (!t) return;
    setTubes(t);
    setHist((h) => h.slice(0, -pours));
    setSel(null);
    setNudge(null);
    settle(t);
  };
  const restart = () => {
    const t = makeFlacons(level);
    nudges.giveBack();
    setTubes(t);
    setHist([]);
    setSel(null);
    setNudge(null);
    settle(t);
  };
  /** Lifts the flask to pour and lights up the other one; or says how far to go back when this can't be finished any more. */
  function help() {
    // Asked again without having moved: the same answer, for nothing.
    if (nudge || !nudges.left) return;
    const key = (t: Tubes) => JSON.stringify(t);
    if (!way.current.has(key(tubes))) {
      const found = solve(tubes);
      if (!found) {
        const back = poursToTakeBack(hist, tubes);
        // Nothing found, nothing spent.
        if (back > 0) nudges.spend();
        return setNudge({ back });
      }
      let t = tubes;
      way.current.clear();
      for (const m of found) {
        way.current.set(key(t), m);
        t = pour(t, ...m)!;
      }
    }
    const [from, to] = way.current.get(key(tubes))!;
    nudges.spend();
    setSel(from);
    setNudge({ to });
  }

  let k = 0;
  const btn = "min-h-11 rounded-full border-[1.5px] px-4 text-sm font-bold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
  const plain = { background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD };
  const strong = { background: P.sky, borderColor: P.skyD, color: P.sageInk, outlineColor: P.sageD };
  const back = nudge && "back" in nudge ? nudge.back : 0;
  const onto = nudge && "to" in nudge ? nudge.to : null;
  return (
    <>
      <div ref={stand} className="relative mt-3 flex flex-col gap-1.5 rounded-[1.2rem] border-[1.5px] px-1.5 pb-1.5 pt-2.5" style={{ background: P.paper, borderColor: "#e6dcc5" }}>
        {rows.map((n, ri) => (
          <div key={ri} className="grid items-end gap-1 px-1 pt-5" style={{ gridTemplateColumns: `repeat(${widest}, 1fr)`, background: `linear-gradient(180deg, transparent calc(100% - 10px), ${P.wood} calc(100% - 10px))` }}>
            {Array.from({ length: n }, () => {
              const i = k++;
              const p = view.pours.find((q) => q.phase !== "waits" && uses(q, i));
              const active = p?.from === i ? p : undefined;
              // While a pour plays, the flask it comes from still has its old layers (the poured ones drain), the other already has the new ones (they fill).
              const t = p?.to === i ? moved(view.tubes, p)[i]! : view.tubes[i]!;
              const leaving = active ? active.n : 0;
              const arriving = p?.to === i ? p.n : 0;
              const poured = p && (p.phase === "runs" || p.phase === "back");
              return (
                <button
                  key={i}
                  ref={(el) => {
                    flasks.current[i] = el;
                  }}
                  type="button"
                  onClick={() => tap(i)}
                  aria-label={`Flacon ${i + 1}${sel === i ? ", choisi" : onto === i ? ", à remplir" : ""}`}
                  aria-pressed={sel === i}
                  className="relative w-full max-w-11 justify-self-center focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    transformOrigin: "50% 0",
                    transform: active && active.phase !== "back" ? `translate(${active.dx}px, ${active.dy}px) rotate(${active.deg}deg)` : sel === i && !p ? "translateY(-18px)" : undefined,
                    transition: `transform ${active ? (active.phase === "leans" ? T_LEAN : T_BACK) * active.pace : 180}ms ease-in-out`,
                    zIndex: active ? 20 : undefined,
                    outlineColor: P.sageD,
                    // Chosen while it is busy, it can't be lifted: it is circled.
                    boxShadow: onto === i ? `0 0 0 4px ${P.paper}, 0 0 0 8px ${P.sageD}` : sel === i && p ? `0 0 0 3px ${P.paper}, 0 0 0 6px ${P.skyD}` : undefined,
                    borderRadius: "8px 8px 24px 24px",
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
                      const full = (draining && poured) || (growing && !poured) ? 0 : 25;
                      return <span key={j} className={`flex items-center justify-center overflow-hidden ${j === 0 ? "rounded-b-[18px]" : ""}`} style={{ height: `${full}%`, background: LIQUIDS[c], boxShadow: "inset 0 1.5px 0 rgba(255,255,255,.7), inset 0 -3px 0 rgba(0,0,0,.08)", transition: draining || growing ? `height ${T_RUN * p!.pace}ms linear` : undefined }}>{signs && <Sign liquid={c} />}</span>;
                    })}
                    <span aria-hidden className="pointer-events-none absolute bottom-[18px] left-[5px] top-1.5 w-[5px] rounded-full" style={{ background: "rgba(255,255,255,.7)" }} />
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        {view.pours.map(
          (p) =>
            (p.phase === "leans" || p.phase === "runs") && (
              <span key={p.id} aria-hidden className="pointer-events-none absolute z-30 w-1 rounded-full" style={{ left: p.sx - 2, top: p.sy, height: p.sh, background: p.color, transformOrigin: "50% 0", transform: p.phase === "runs" ? "scaleY(1)" : "scaleY(0)", transition: `transform ${(T_RUN * p.pace) / 3}ms ease-in` }} />
            ),
        )}
      </div>
      <p role="status" className={`mt-3 min-h-7 text-center text-lg ${SERIF}`} style={{ color: P.sageInk }}>
        {solved
          ? "Chaque couleur a trouvé son flacon 🧪"
          : onto != null
            ? "Verse le flacon choisi dans celui qui est entouré."
            : back > 0
              ? `D’ici, on ne peut plus finir. Reviens ${back === 1 ? "un coup" : `${back} coups`} en arrière : de là, c’est possible.`
              : nudge
                ? "Là, je sèche. Essaie de revenir un coup en arrière."
                : ""}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {back > 1 && (
          <button type="button" className={btn} style={strong} onClick={() => takeBack(back)}>
            Revenir {back} coups en arrière
          </button>
        )}
        {!over && (
          <button type="button" className={btn} style={plain} onClick={help} disabled={!nudges.left && !nudge}>
            {nudges.left ? `Coup de pouce (${nudges.left})` : "Plus de coup de pouce"}
          </button>
        )}
        <button type="button" className={btn} style={plain} onClick={() => takeBack(1)} disabled={hist.length === 0 || over}>
          Un coup en arrière
        </button>
        <StartOver
          question={hist.length === 1 ? "Recommencer ce niveau depuis le début ? Ton versement sera perdu." : `Recommencer ce niveau depuis le début ? Tes ${hist.length} versements seront perdus.`}
          className={btn}
          style={plain}
          loses={hist.length > 0 && !over}
          onRestart={restart}
        />
        <button type="button" className={btn} style={plain} onClick={toggleSigns}>
          {signs ? "Retirer les symboles" : "Mettre des symboles"}
        </button>
        {solved && hasNext && (
          <button type="button" className={btn} style={strong} onClick={onNext}>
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
        Touche un flacon, puis un autre : la couche du dessus se verse dessus si c’est la même couleur (ou s’il est vide). Chaque flacon doit finir d’une seule couleur. Pas besoin d’attendre qu’un versement soit fini pour lancer le suivant. Tu as trois coups de pouce par niveau.
      </p>
      <LevelBar level={levels.cur} best={levels.best} onGo={go} />
      <p className="mt-1.5 text-center text-sm" style={{ color: P.muted }}>
        {spec.colors} couleurs · {total} flacons sur {spec.rows.length} étagère{spec.rows.length > 1 ? "s" : ""}
      </p>
      <Shelves key={levels.cur} level={levels.cur} hasNext onSolved={() => finish(levels.cur)} onNext={() => go(levels.cur + 1)} />
    </div>
  );
}
