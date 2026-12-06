"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { H, W, minesLeft, newBoard, reveal, toggleFlag, type Board, type Cell } from "@/modules/arcade/domain/minesweeper";
import { Banner, Curtain, HiLine, PauseButton, PauseCurtain, usePause, useScore } from "../useScore";

const COLORS = ["", "#29e0ff", "#39ffb0", "#ff4d5e", "#c04dff", "#ff7a29", "#ffcc29", "#e8e8f4", "#8a8aa8"];

/** One square. Memoised, so a click redraws only the squares that changed, not the 81. With a mouse it
 * answers on the press (not the release), which is what makes it feel instant; a finger keeps the click. */
const Square = memo(function Square({ c, i, boom, act }: { c: Cell; i: number; boom: boolean; act: (i: number, asFlag: boolean) => void }) {
  return (
    <button
      type="button"
      role="gridcell"
      aria-label={c.open ? (c.mine ? "mine" : c.n ? `${c.n}` : "vide") : c.flag ? "drapeau" : "case fermée"}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") return;
        e.preventDefault();
        if (e.button === 0) act(i, false);
        else if (e.button === 2) act(i, true);
      }}
      onClick={(e) => {
        // Mouse clicks were handled on the press; this is the finger, the pen and the keyboard.
        if (e.detail === 0 || (e.nativeEvent as PointerEvent).pointerType !== "mouse") act(i, false);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`aspect-square select-none touch-manipulation rounded-[3px] border text-2xl leading-none ${c.open ? (boom ? "border-[#ff4d5e] bg-[#ff4d5e]/40" : "border-[#15152b] bg-[#0b0b18]") : "border-[#33335c] bg-gradient-to-b from-[#26264a] to-[#15152b] hover:from-[#33335c] active:from-[#33335c]"}`}
      style={{ color: c.open && !c.mine ? COLORS[c.n] : undefined, textShadow: c.open && c.n ? `0 0 8px ${COLORS[c.n]}` : undefined }}
    >
      {c.open ? (c.mine ? "✹" : c.n || "") : c.flag ? <span className="text-[#ff3ec9]">⚑</span> : ""}
    </button>
  );
}, (a, b) => a.i === b.i && a.boom === b.boom && a.act === b.act && a.c.open === b.c.open && a.c.flag === b.c.flag && a.c.mine === b.c.mine && a.c.n === b.c.n);

export function Minesweeper({ best }: { best: number | null }) {
  const [board, setBoard] = useState<Board>(newBoard);
  const [flagMode, setFlagMode] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const startedAt = useRef<number | null>(null);
  const { result, submit, reset } = useScore("demineur");
  const { paused, toggle, resume } = usePause(board.laid && board.status === "playing");
  const pausedAt = useRef<number | null>(null);

  // The clock runs from the first reveal until the game ends.
  useEffect(() => {
    if (!board.laid || board.status !== "playing" || paused) return;
    startedAt.current ??= Date.now();
    const t = setInterval(() => setSeconds(Math.min(999, Math.floor((Date.now() - startedAt.current!) / 1000))), 100);
    return () => clearInterval(t);
  }, [board.laid, board.status, paused]);

  // The clock stops while paused: what was spent paused is taken off the start.
  useEffect(() => {
    if (paused) pausedAt.current = Date.now();
    else if (pausedAt.current !== null) {
      if (startedAt.current !== null) startedAt.current += Date.now() - pausedAt.current;
      pausedAt.current = null;
    }
  }, [paused]);

  // A win sends the time on the clock (it stopped with the game).
  const sent = useRef(false);
  useEffect(() => {
    if (board.status === "won" && !sent.current) {
      sent.current = true;
      void submit(Math.max(1, seconds));
    }
  }, [board.status, seconds, submit]);

  const act = useCallback(
    (i: number, asFlag: boolean) => {
      setBoard((b) => (asFlag || flagMode ? toggleFlag(b, i) : reveal(b, i, () => Math.random())));
    },
    [flagMode],
  );

  function again() {
    setBoard(newBoard());
    setSeconds(0);
    startedAt.current = null;
    setFlagMode(false);
    resume();
    sent.current = false;
    reset();
  }

  return (
    <div className="relative bg-black p-3">
      <div className="flex items-center justify-between pb-2 text-3xl uppercase tracking-widest text-[#29e0ff]">
        <span className="tabular-nums" aria-label="Mines restantes">
          ✱ {String(minesLeft(board)).padStart(2, "0")}
        </span>
        <button type="button" onClick={() => setFlagMode((f) => !f)} aria-pressed={flagMode} className={`min-h-11 rounded-md border-2 px-3 text-xl ${flagMode ? "border-[#ff3ec9] bg-[#ff3ec9]/20 text-[#ff3ec9]" : "border-[#2d2d52] text-[#8a8aa8]"}`}>
          ⚑ Drapeau
        </button>
        <span className="tabular-nums" aria-label="Temps">
          {String(seconds).padStart(3, "0")} s
        </span>
      </div>
      <p className="pb-2 text-center text-xl">
        <HiLine best={best} score={0} better="low" unit="s" />
      </p>
      <PauseCurtain paused={paused} onResume={resume} />
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${W}, minmax(0, 1fr))` }} role="grid" aria-label="Champ de mines" onContextMenu={(e) => e.preventDefault()}>
        {board.cells.map((c, i) => (
          <Square key={i} c={c} i={i} boom={board.boom === i} act={act} />
        ))}
      </div>
      {board.status !== "playing" && (
        <Curtain title={board.status === "won" ? "Gagné !" : "Boum !"} lines={board.status === "won" ? [`Déminé en ${seconds} s`] : ["Une mine… on recommence ?"]} onAgain={again}>
          {board.status === "won" && <Banner result={result} />}
        </Curtain>
      )}
      <div className="flex items-center gap-3 pt-3">
        <PauseButton show={board.laid && board.status === "playing"} paused={paused} onToggle={toggle} />
        <p className="flex-1 text-center text-lg text-[#8a8aa8]">{H * W - 10} cases sûres · 10 mines</p>
        <span aria-hidden className="w-16" />
      </div>
    </div>
  );
}
