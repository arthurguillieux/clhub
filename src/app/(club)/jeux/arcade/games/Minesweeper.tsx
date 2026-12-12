"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { H, W, minesLeft, newBoard, reveal, toggleFlag, type Board, type Cell } from "@/modules/arcade/domain/minesweeper";
import { Banner, Curtain, HiLine, PauseButton, PauseCurtain, usePause, useScore } from "../useScore";

const COLORS = ["", "#2f5f8a", "#3d6b2a", "#b03a2e", "#6b3a8a", "#a4561a", "#1f6f6a", "#2f3d2b", "#555"];

/** A mole who did not like the mower: glasses, pink nose, two paws on the edge of its hole. */
function Mole() {
  return (
    <svg viewBox="0 0 24 24" className="h-[86%] w-[86%]" aria-hidden>
      <ellipse cx="12" cy="20" rx="11" ry="3.5" fill="#6b4a2f" />
      <path d="M4 20C4 8 7 4 12 4s8 4 8 16z" fill="#4a3b38" />
      <circle cx="8.8" cy="10" r="2.6" fill="#fff" stroke="#1d1614" strokeWidth="0.9" />
      <circle cx="15.2" cy="10" r="2.6" fill="#fff" stroke="#1d1614" strokeWidth="0.9" />
      <path d="M11.4 10h1.2M7 6.4l3.4 1.2M17 6.4l-3.4 1.2" stroke="#1d1614" strokeWidth="0.9" fill="none" />
      <circle cx="9.1" cy="10.2" r="0.9" fill="#000" />
      <circle cx="14.9" cy="10.2" r="0.9" fill="#000" />
      <ellipse cx="12" cy="14.2" rx="2.6" ry="1.9" fill="#f29aa6" />
      <ellipse cx="6" cy="19" rx="2.4" ry="1.5" fill="#f2b8a8" />
      <ellipse cx="18" cy="19" rx="2.4" ry="1.5" fill="#f2b8a8" />
    </svg>
  );
}

/** The flag: a wooden stake with a red ribbon, pushed into the grass. */
function Stake() {
  return (
    <svg viewBox="0 0 24 24" className="h-[78%] w-[78%]" aria-hidden>
      <path d="M10 3h4v16l-2 3-2-3z" fill="#c8955a" stroke="#6b4a2f" strokeWidth="1" />
      <path d="M14 5l8 3-8 4z" fill="#e0503c" stroke="#8a2a1f" strokeWidth="0.8" />
    </svg>
  );
}

/** Long grass, a few blades drawn over a green square. */
const GRASS = "bg-[#7fa35c] bg-[repeating-linear-gradient(75deg,transparent_0_5px,rgba(40,80,25,0.28)_5px_6px),repeating-linear-gradient(105deg,transparent_0_7px,rgba(210,240,150,0.25)_7px_8px)]";

/** One square. Memoised, so a click redraws only the squares that changed, not the 81. With a mouse it
 * answers on the press (not the release), which is what makes it feel instant; a finger keeps the click.
 * The click that follows a mouse press is skipped by remembering the press itself, not by what the click says it
 * is: some iPhones report the click of a tap as coming from a "mouse", and then nothing would answer. */
const LONG_PRESS_MS = 420;

const Square = memo(function Square({ c, i, boom, act }: { c: Cell; i: number; boom: boolean; act: (i: number, asFlag: boolean) => void }) {
  // Mowed in stripes, like a lawn that is looked after.
  const stripe = (i % 9) % 2 ? "bg-[#efe6cf]" : "bg-[#e6dcc0]";
  const pressedAt = useRef(-Infinity);
  // A finger held on a square plants (or pulls) a stake: the phone's right click. Moving the finger, or lifting it
  // early, is just a tap or a scroll. The click that may follow a long press is dropped, whenever it comes.
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null);
  const skipClickBefore = useRef(-Infinity);
  const longPressed = useRef(false);
  const endHold = () => {
    if (hold.current) window.clearTimeout(hold.current.timer);
    hold.current = null;
  };
  useEffect(() => endHold, []);
  return (
    <button
      type="button"
      role="gridcell"
      aria-label={c.open ? (c.mine ? "taupe" : c.n ? `${c.n}` : "vide") : c.flag ? "piquet" : "case fermée"}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") {
          endHold();
          longPressed.current = false;
          hold.current = {
            x: e.clientX,
            y: e.clientY,
            timer: window.setTimeout(() => {
              hold.current = null;
              longPressed.current = true;
              act(i, true);
            }, LONG_PRESS_MS),
          };
          return;
        }
        e.preventDefault();
        if (e.button === 0) {
          pressedAt.current = e.timeStamp;
          act(i, false);
        } else if (e.button === 2) act(i, true);
      }}
      onPointerMove={(e) => {
        if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 10) endHold();
      }}
      onPointerUp={(e) => {
        endHold();
        if (longPressed.current) {
          longPressed.current = false;
          skipClickBefore.current = e.timeStamp + 600;
        }
      }}
      onPointerCancel={endHold}
      onClick={(e) => {
        // A click right after a mouse press was handled on the press; everything else (finger, pen, keyboard) lands here.
        if (e.timeStamp - pressedAt.current < 1000) return;
        // …and the one a long press may leave behind was handled by the long press.
        if (e.timeStamp < skipClickBefore.current) return;
        act(i, false);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`grid aspect-square select-none place-items-center touch-manipulation [-webkit-touch-callout:none] rounded-[5px] border text-2xl font-bold leading-none ${c.open ? (boom ? "border-[#8a2a1f] bg-[#c8795a]" : `border-[#cdbf9c] ${stripe}`) : `border-[#5d7f40] ${GRASS} hover:brightness-110 active:brightness-125`}`}
      style={{ color: c.open && !c.mine ? COLORS[c.n] : undefined }}
    >
      {c.open ? c.mine ? <Mole /> : c.n || "" : c.flag ? <Stake /> : ""}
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
    <div className="relative bg-[#3d4a3c] p-3">
      <div className="flex items-center justify-between pb-2 text-3xl uppercase tracking-widest text-[#efe6d4]">
        <span className="tabular-nums" aria-label="Taupes restantes">
          <span aria-hidden>🕳️</span> {String(minesLeft(board)).padStart(2, "0")}
        </span>
        <button type="button" onClick={() => setFlagMode((f) => !f)} aria-pressed={flagMode} className={`min-h-11 rounded-md border-2 px-3 text-xl ${flagMode ? "border-[#f2b25a] bg-[#f2b25a]/25 text-[#ffd9a0]" : "border-[#7f9a6c] text-[#c9d8bc]"}`}>
          ⚑ Piquet
        </button>
        <span className="tabular-nums" aria-label="Temps">
          {String(seconds).padStart(3, "0")} s
        </span>
      </div>
      <p className="pb-2 text-center text-xl">
        <HiLine best={best} score={0} better="low" unit="s" />
      </p>
      <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${W}, minmax(0, 1fr))` }} role="grid" aria-label="La pelouse" onContextMenu={(e) => e.preventDefault()}>
        {board.cells.map((c, i) => (
          <Square key={i} c={c} i={i} boom={board.boom === i} act={act} />
        ))}
      </div>
      {board.status !== "playing" && (
        <Curtain title={board.status === "won" ? "Impeccable !" : "La taupe !"} lines={board.status === "won" ? [`Pelouse tondue en ${seconds} s`] : ["Elle n’a pas aimé la tondeuse."]} onAgain={again}>
          {board.status === "won" && <Banner result={result} />}
        </Curtain>
      )}
      <div className="flex items-center gap-3 pt-3">
        <PauseButton show={board.laid && board.status === "playing"} paused={paused} onToggle={toggle} />
        <p className="flex-1 text-center text-lg text-[#c9d8bc]">{H * W - 10} carrés à tondre · 10 taupes</p>
        <span aria-hidden className="w-16" />
      </div>
    </div>
  );
}
