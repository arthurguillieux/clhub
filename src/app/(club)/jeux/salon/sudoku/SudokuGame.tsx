"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LEVELS, PEERS, conflicts, emptyCount, enter, gridOf, helpCell, isDone, isGiven, newSudoku, pencil, placed, reveal, wrongCells, type Sudoku } from "@/modules/salon/domain/sudoku";
import { GRIDS_PER_LEVEL } from "@/modules/salon/domain/sudokuGrids";
import { MiniSudoku } from "../Decor";
import { Cheer } from "../Cheer";
import { P, SERIF } from "../palette";

const KEY = "salon-sudoku-v1";
const HISTORY_MAX = 150;
const ENTRY = "#3f6a8a";
const WRONG = "#b5544c";
/** The grid is a quilt: the nine boxes in three pastels, so that two neighbours never match. */
const BOX_TONES = ["#eaf2e4", "#fbebe8", "#e8f0f7"];
/** The box lines, deep sage, and the thin lines inside a box. */
const LINE = P.sageInk;
const THIN = "#cddcc6";
/** One pastel for each digit of the pad. */
const DIGIT_TONES = [P.blush, P.sky, P.butter, P.sage, P.lilac, P.peach, "#e8bcb7", "#b3cde0", "#ead9a0"];
/** A pastel for each level: sage, butter, blush, with the deeper tone of each for its edge. */
const LEVEL_TONES = [
  { bg: P.sage, edge: P.sageD },
  { bg: P.butter, edge: P.butterD },
  { bg: P.blush, edge: P.blushD },
];

/** A step back is only the digits and notes of the same grid. */
interface Step {
  entries: number[];
  notes: number[];
}
/** What the player wrote in a grid, kept apart for each grid. */
interface Mine {
  e: number[];
  o: number[];
}
/** What is kept on this device: the grid being played, the last grid of each level, what was written in each grid, the grids finished. */
interface Saved {
  l: number;
  n: number;
  last: number[];
  saves: Record<string, Mine>;
  done: string[];
  /** How to go back, in the current grid only. */
  hist: Step[];
}

const gridKey = (l: number, n: number) => `${l}-${n}`;
const START: Saved = { l: 0, n: 1, last: [1, 1, 1], saves: {}, done: [], hist: [] };

const listeners = new Set<() => void>();
const read = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
let memory: string | null = null; // storage blocked: the progress still lives for this visit

const digits = (v: unknown, max: number): v is number[] => Array.isArray(v) && v.length === 81 && v.every((x) => Number.isInteger(x) && x >= 0 && x <= max);

/** What the phone kept, read back with distrust: anything odd is left out, and a grid is never lost for a bad neighbour. */
function parse(raw: string | null): Saved {
  if (!raw) return START;
  try {
    const o = JSON.parse(raw) as Partial<Saved>;
    const int = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : d);
    const l = int(o.l, 0, LEVELS.length - 1, 0);
    const saves: Record<string, Mine> = {};
    for (const [k, v] of Object.entries(o.saves ?? {})) if (/^[0-2]-\d+$/.test(k) && v && digits(v.e, 9) && digits(v.o, 0x3fe)) saves[k] = { e: v.e, o: v.o };
    const hist = (Array.isArray(o.hist) ? o.hist : []).filter((h): h is Step => !!h && digits((h as Step).entries, 9) && digits((h as Step).notes, 0x3fe)).slice(-HISTORY_MAX);
    return {
      l,
      n: int(o.n, 1, GRIDS_PER_LEVEL, 1),
      last: [0, 1, 2].map((k) => int(Array.isArray(o.last) ? o.last[k] : 1, 1, GRIDS_PER_LEVEL, 1)),
      saves,
      done: (Array.isArray(o.done) ? o.done : []).filter((k): k is string => typeof k === "string" && /^[0-2]-\d+$/.test(k)),
      hist,
    };
  } catch {
    return START;
  }
}

function useSaved() {
  const raw = useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => read() ?? memory,
    () => null,
  );
  const saved = useMemo(() => parse(raw), [raw]);
  const save = useCallback((s: Saved) => {
    const text = JSON.stringify({ ...s, hist: s.hist.slice(-HISTORY_MAX) });
    memory = text;
    try {
      localStorage.setItem(KEY, text);
    } catch {
      /* private mode: the progress is kept for this visit only */
    }
    listeners.forEach((l) => l());
  }, []);
  return { saved, save };
}

const btn = "min-h-11 rounded-full border-[1.5px] px-4 text-sm font-bold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
const btnStyle = { background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD } as const;
const on = (extra: { background: string; borderColor: string }) => ({ ...btnStyle, ...extra });
/** A button in a soft colour of its own (its deeper tone for the edge). */
const tone = (bg: string, edge: string) => on({ background: bg, borderColor: edge });

/** One grid: the board, the digits, and the buttons. Re-mounted (key) whenever the grid changes. */
function Board({ game, saved, save, onNext }: { game: Sudoku; saved: Saved; save: (s: Saved) => void; onNext: (() => void) | null }) {
  const [sel, setSel] = useState<number | null>(null);
  const [pencilOn, setPencilOn] = useState(false);
  const [checked, setChecked] = useState(false);
  /** What the last little help gave. */
  const [helped, setHelped] = useState("");
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const { hist } = saved;
  const key = gridKey(game.level, game.n);

  const grid = gridOf(game);
  const done = isDone(game);
  // The grid just finished in front of us (not one reopened already done): a small celebration; a step back ends it.
  const [wasDone, setWasDone] = useState(done);
  const [cheer, setCheer] = useState(false);
  if (done !== wasDone) {
    setWasDone(done);
    setCheer(done);
  }
  const bad = useMemo(() => new Set(checked ? wrongCells(game) : []), [checked, game]);
  const clash = useMemo(() => conflicts(grid), [grid]);
  const count = placed(game);
  const selDigit = sel !== null ? grid[sel]! : 0;
  const peers = useMemo(() => new Set(sel !== null ? PEERS[sel] : []), [sel]);

  const keep = (next: Sudoku, nextHist: Step[]) => {
    setHelped("");
    save({ ...saved, saves: { ...saved.saves, [key]: { e: next.entries, o: next.notes } }, done: isDone(next) && !saved.done.includes(key) ? [...saved.done, key] : saved.done, hist: nextHist });
  };
  const apply = (next: Sudoku | null) => {
    if (!next) return;
    keep(next, [...hist, { entries: game.entries, notes: game.notes }]);
    setChecked(false);
  };
  const press = (d: number) => {
    if (sel === null || done) return;
    apply(pencilOn && d ? pencil(game, sel, d) : enter(game, sel, d));
  };
  /** A cell chosen or not, there is always something to help with. */
  const help = () => {
    const i = helpCell(game, sel);
    if (i === null) return;
    apply(reveal(game, i));
    setSel(i);
    setHelped(`Un ${game.solution[i]}, ligne ${Math.floor(i / 9) + 1}, colonne ${(i % 9) + 1}`);
  };
  const undo = () => {
    const prev = hist[hist.length - 1];
    if (!prev) return;
    keep({ ...game, entries: prev.entries, notes: prev.notes }, hist.slice(0, -1));
    setChecked(false);
  };
  // Ctrl+Z (Cmd+Z on a Mac) takes the last move back, like the button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "z") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const restart = () => {
    if (game.entries.some(Boolean) || game.notes.some(Boolean)) apply({ ...game, entries: game.entries.map(() => 0), notes: game.notes.map(() => 0) });
    setSel(null);
  };

  const move = (i: number, dr: number, dc: number) => {
    const r = Math.min(8, Math.max(0, Math.floor(i / 9) + dr));
    const c = Math.min(8, Math.max(0, (i % 9) + dc));
    const j = r * 9 + c;
    setSel(j);
    cells.current[j]?.focus();
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (/^[1-9]$/.test(e.key)) press(Number(e.key));
    else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") press(0);
    else if (e.key === "ArrowUp") move(i, -1, 0);
    else if (e.key === "ArrowDown") move(i, 1, 0);
    else if (e.key === "ArrowLeft") move(i, 0, -1);
    else if (e.key === "ArrowRight") move(i, 0, 1);
    else return;
    e.preventDefault();
  };

  const wrongNow = wrongCells(game).length;
  const status = done ? "Grille terminée 🧩 Bravo !" : checked ? (wrongNow ? `${wrongNow} case${wrongNow > 1 ? "s" : ""} à revoir` : "Tout est juste pour l’instant ✓") : helped;

  return (
    <>
      {cheer && (
        <Cheer
          title="Grille terminée, bravo !"
          text={onNext ? "Chaque chiffre est à sa place. La suivante t’attend, ou admire encore celle-ci." : "Chaque chiffre est à sa place. Tu viens de finir la dernière grille de ce niveau."}
          emoji="🌿🧩🌿"
          actions={[...(onNext ? [{ label: "Grille suivante", onClick: onNext, tone: "butter" as const }] : []), { label: "Voir la grille", onClick: () => setCheer(false), tone: "cream" as const }]}
        />
      )}
      <div role="group" aria-label="Grille de sudoku" className="mx-auto mt-3 grid w-full max-w-[26rem] overflow-hidden rounded-2xl border-[3px]" style={{ gridTemplateColumns: "repeat(9, minmax(0, 1fr))", borderColor: LINE, background: P.paper, boxShadow: "0 10px 24px -14px rgba(90,70,40,.4)" }}>
        {grid.map((d, i) => {
          const r = Math.floor(i / 9);
          const c = i % 9;
          const given = isGiven(game, i);
          const isSel = sel === i;
          const note = game.notes[i]!;
          const wrong = bad.has(i);
          const bg = isSel ? "#f5e2a8" : wrong ? "#f3b8b1" : clash.has(i) ? "#f8cfca" : selDigit && d === selDigit ? "#d8cbe6" : peers.has(i) ? "#fbf1c9" : BOX_TONES[(Math.floor(r / 3) + Math.floor(c / 3)) % 3]!;
          const notesText = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => note & (1 << n)).join(" ");
          return (
            <button
              key={i}
              ref={(el) => {
                cells.current[i] = el;
              }}
              type="button"
              aria-label={`Ligne ${r + 1}, colonne ${c + 1}, ${d ? `${given ? "indice " : ""}${d}` : "vide"}${notesText ? `, notes : ${notesText}` : ""}`}
              aria-pressed={isSel}
              onClick={() => setSel(i)}
              onKeyDown={(e) => onKey(e, i)}
              className="relative block min-w-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2"
              style={{ aspectRatio: "1", background: bg, outlineColor: P.sageD, containerType: "inline-size", borderStyle: "solid", borderColor: THIN, borderWidth: `${r === 0 ? 0 : r % 3 === 0 ? 2 : 1}px 0 0 ${c === 0 ? 0 : c % 3 === 0 ? 2 : 1}px`, borderTopColor: r % 3 === 0 ? LINE : THIN, borderLeftColor: c % 3 === 0 ? LINE : THIN }}
            >
              {d ? (
                <span className="grid h-full w-full place-items-center">
                  {/* Each digit has its own pastel, the same as on the pad: a disc behind it, deeper edge for what the player wrote. */}
                  <span className="grid place-items-center rounded-full leading-none" style={{ width: "82%", height: "82%", fontSize: "56cqw", background: DIGIT_TONES[d - 1], color: "#3e3e36", fontWeight: given ? 800 : 700, boxShadow: wrong || clash.has(i) ? `0 0 0 2.5px ${WRONG}` : given ? "inset 0 0 0 1px rgba(74,74,64,.22)" : `0 0 0 2px ${ENTRY}` }}>
                    {d}
                  </span>
                </span>
              ) : note ? (
                <span aria-hidden className="grid h-full w-full grid-cols-3 grid-rows-3 p-[6%] text-center leading-none" style={{ fontSize: "24cqw", color: P.muted }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span key={n} className="grid place-items-center">
                      {note & (1 << n) ? n : ""}
                    </span>
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <p role="status" className={`mt-3 min-h-7 text-center text-lg ${SERIF}`} style={{ color: wrongNow && checked && !done ? WRONG : P.sageInk }}>
        {status}
      </p>

      <div role="group" aria-label="Chiffres" className="mx-auto mt-1 grid max-w-[26rem] grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button key={d} type="button" aria-label={`${pencilOn ? "Noter" : "Écrire"} ${d}`} disabled={sel === null || done || count[d]! >= 9} onClick={() => press(d)} className="grid min-h-12 place-items-center rounded-2xl border-[1.5px] text-xl font-bold disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: DIGIT_TONES[d - 1], borderColor: pencilOn ? P.lilacD : "rgba(74,74,64,.18)", borderStyle: pencilOn ? "dashed" : "solid", color: P.sageInk, outlineColor: P.sageD }}>
            <span className="leading-none">{d}</span>
            <span aria-hidden className="text-[10px] font-semibold leading-none" style={{ color: P.muted }}>
              {count[d]! >= 9 ? "fini" : `${9 - count[d]!} à placer`}
            </span>
          </button>
        ))}
        <button type="button" disabled={sel === null || done} onClick={() => press(0)} className="min-h-12 rounded-2xl border-[1.5px] text-sm font-bold disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: P.paper, borderColor: "#cdbf9f", color: P.sageInk, outlineColor: P.sageD }}>
          Effacer
        </button>
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button type="button" className={btn} style={pencilOn ? tone(P.lilac, P.lilacD) : tone("#f1ecf7", P.lilac)} aria-pressed={pencilOn} onClick={() => setPencilOn((v) => !v)}>
          ✎ Crayon
        </button>
        <button type="button" className={btn} style={tone("#e6eff6", P.sky)} onClick={undo} disabled={hist.length === 0}>
          Un coup en arrière
        </button>
        <button type="button" className={btn} style={tone("#fbf2d3", P.butter)} onClick={help} disabled={done}>
          Un coup de pouce
        </button>
        <button type="button" className={btn} style={tone("#e9f1e3", P.sage)} onClick={() => setChecked(true)} disabled={done}>
          Vérifier
        </button>
        <button type="button" className={btn} style={tone("#fbeadb", P.peach)} onClick={restart}>
          Recommencer cette grille
        </button>
      </div>
    </>
  );
}

export function SudokuGame() {
  const { saved, save } = useSaved();
  const [picking, setPicking] = useState(false);
  const { l, n } = saved;
  const key = gridKey(l, n);
  const mine = saved.saves[key];
  const base = useMemo(() => newSudoku(l, n), [l, n]);
  const game = useMemo<Sudoku>(() => (mine ? { ...base, entries: mine.e.map((e, i) => (base.puzzle[i] ? 0 : e)), notes: mine.o } : base), [base, mine]);
  const finished = saved.done.includes(key);

  const go = (nl: number, nn: number) => {
    const k = Math.min(GRIDS_PER_LEVEL, Math.max(1, nn));
    save({ ...saved, l: nl, n: k, last: saved.last.map((v, i) => (i === nl ? k : v)), hist: [] });
    setPicking(false);
  };
  const doneIn = (level: number) => saved.done.filter((k) => k.startsWith(`${level}-`)).length;

  return (
    <div>
      <div className="flex items-center gap-3">
        <MiniSudoku size={56} />
        <h1 className={`text-3xl leading-tight ${SERIF}`} style={{ color: P.sageInk }}>
          Le sudoku
        </h1>
      </div>
      <p className="mt-1 text-sm" style={{ color: P.muted }}>
        Chaque ligne, chaque colonne et chaque carré de 3×3 contient les chiffres de 1 à 9, une seule fois. Touche une case, puis un chiffre. Le crayon sert à noter les possibilités.
      </p>

      <div role="group" aria-label="Niveau" className="mt-3 flex flex-wrap justify-center gap-2">
        {LEVELS.map((name, lv) => (
          <button key={name} type="button" aria-pressed={l === lv} className={btn} style={l === lv ? tone(LEVEL_TONES[lv]!.bg, LEVEL_TONES[lv]!.edge) : tone(P.paper, LEVEL_TONES[lv]!.bg)} onClick={() => go(lv, saved.last[lv]!)}>
            {name} <span style={{ color: P.muted, fontWeight: 600 }}>{doneIn(lv)}/{GRIDS_PER_LEVEL}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-center gap-2">
        <button type="button" aria-label="Grille précédente" className={`${btn} min-w-11 px-0`} style={tone(P.paper, LEVEL_TONES[l]!.bg)} disabled={n <= 1} onClick={() => go(l, n - 1)}>
          ‹
        </button>
        <button type="button" aria-expanded={picking} aria-label={`Grille ${n} sur ${GRIDS_PER_LEVEL}, choisir une grille`} className={`${btn} min-w-40`} style={tone(`color-mix(in srgb, ${LEVEL_TONES[l]!.bg} 40%, transparent)`, LEVEL_TONES[l]!.bg)} onClick={() => setPicking((v) => !v)}>
          Grille {n} / {GRIDS_PER_LEVEL} {finished ? "✓" : ""}
        </button>
        <button type="button" aria-label="Grille suivante" className={`${btn} min-w-11 px-0`} style={tone(P.paper, LEVEL_TONES[l]!.bg)} disabled={n >= GRIDS_PER_LEVEL} onClick={() => go(l, n + 1)}>
          ›
        </button>
      </div>
      <p className="mt-1.5 text-center text-sm" style={{ color: P.muted }}>
        {emptyCount(game)} case{emptyCount(game) > 1 ? "s" : ""} à remplir · les grilles montent doucement en difficulté
      </p>

      {picking && (
        <div role="group" aria-label="Choisir une grille" className="mx-auto mt-2 grid max-w-[26rem] grid-cols-6 gap-1.5">
          {Array.from({ length: GRIDS_PER_LEVEL }, (_, k) => k + 1).map((g) => {
            const k = gridKey(l, g);
            const isDone_ = saved.done.includes(k);
            const started = !isDone_ && !!saved.saves[k] && (saved.saves[k]!.e.some(Boolean) || saved.saves[k]!.o.some(Boolean));
            return (
              <button key={g} type="button" aria-label={`Grille ${g}${isDone_ ? ", terminée" : started ? ", commencée" : ""}`} aria-pressed={g === n} onClick={() => go(l, g)} className="min-h-11 rounded-xl border-[1.5px] text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: g === n ? LEVEL_TONES[l]!.bg : isDone_ ? "#e4eedd" : started ? "#fbf2d3" : P.paper, borderColor: g === n ? LEVEL_TONES[l]!.edge : isDone_ ? P.sage : started ? P.butter : "#e0d6bf", color: P.sageInk, outlineColor: P.sageD }}>
                {g}
                {isDone_ ? "✓" : started ? "•" : ""}
              </button>
            );
          })}
        </div>
      )}

      <Board key={key} game={game} saved={saved} save={save} onNext={n < GRIDS_PER_LEVEL ? () => go(l, n + 1) : null} />

      {finished && n < GRIDS_PER_LEVEL && (
        <div className="mt-3 text-center">
          <button type="button" className={btn} style={on({ background: P.butter, borderColor: P.butterD })} onClick={() => go(l, n + 1)}>
            Grille suivante
          </button>
        </div>
      )}
    </div>
  );
}
