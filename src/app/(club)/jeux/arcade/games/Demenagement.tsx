"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COLS, KINDS, ROWS, cells, fallDelay, hardDrop, landingY, levelOf, move, newGame, rotate, softDrop, tick, type Kind, type TruckState } from "@/modules/arcade/domain/demenagement";
import { Banner, Curtain, HiLine, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const CELL = 28;
const NEXT_CELL = 18;
const COLORS: Record<Kind, string> = { I: "#4a74c9", O: "#d9a52b", T: "#8a63b8", S: "#3c9d6a", Z: "#c94f6d", J: "#2f8f9a", L: "#d9843b" };
/** What is written on a cell of each kind of pay line. */
const MARKS: Record<Kind, string> = { I: "€", O: "%", T: "h", S: "✓", Z: "!", J: "+", L: "−" };
const PAPER = "#fbfaf5";
const rnd = () => Math.random();

/** One cell of a pay line: a coloured tile with its sign. */
function box(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, kind: Kind, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = COLORS[kind];
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, size - 2, size - 2, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(x + 4, y + 3, size - 8, 3);
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${Math.round(size * 0.55)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(MARKS[kind], x + size / 2, y + size / 2 + 1);
  ctx.globalAlpha = 1;
}

function drawBoard(ctx: CanvasRenderingContext2D, s: TruckState) {
  // Squared paper, a red margin.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
  ctx.lineWidth = 1;
  for (let i = 1; i < COLS; i++) {
    ctx.strokeStyle = i === 1 ? "rgba(201,79,109,0.45)" : "rgba(74,116,201,0.12)";
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, ROWS * CELL);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(74,116,201,0.22)";
  for (let i = 1; i < ROWS; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(COLS * CELL, i * CELL);
    ctx.stroke();
  }
  s.board.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v) box(ctx, c * CELL, r * CELL, CELL, KINDS[v - 1]!);
    }),
  );
  if (!s.alive) return;
  const color = COLORS[s.piece.kind];
  const gy = landingY(s);
  for (const [cx, cy] of cells(s.piece.kind, s.piece.rot)) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.strokeRect((s.piece.x + cx) * CELL + 3, (gy + cy) * CELL + 3, CELL - 6, CELL - 6);
    ctx.globalAlpha = 1;
  }
  for (const [cx, cy] of cells(s.piece.kind, s.piece.rot)) {
    if (s.piece.y + cy >= 0) box(ctx, (s.piece.x + cx) * CELL, (s.piece.y + cy) * CELL, CELL, s.piece.kind);
  }
}

function drawNext(ctx: CanvasRenderingContext2D, kind: Kind) {
  ctx.clearRect(0, 0, 4 * NEXT_CELL, 4 * NEXT_CELL);
  const c = cells(kind, 0);
  const minX = Math.min(...c.map(([x]) => x));
  const maxX = Math.max(...c.map(([x]) => x));
  const minY = Math.min(...c.map(([, y]) => y));
  const maxY = Math.max(...c.map(([, y]) => y));
  const ox = (4 - (maxX - minX + 1)) / 2 - minX;
  const oy = (4 - (maxY - minY + 1)) / 2 - minY;
  for (const [x, y] of c) box(ctx, (x + ox) * NEXT_CELL, (y + oy) * NEXT_CELL, NEXT_CELL, kind);
}

/** A key of the control panel that repeats while held (a thumb parked on ◀ keeps sliding). */
function Hold({ onHold, label, children, wide }: { onHold: () => void; label: string; children: React.ReactNode; wide?: boolean }) {
  const timers = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stop = useCallback(() => {
    clearTimeout(timers.current.t);
    clearInterval(timers.current.i);
  }, []);
  useEffect(() => stop, [stop]);
  return (
    <button
      type="button"
      aria-label={label}
      className={`grid h-16 ${wide ? "w-full text-xl uppercase tracking-widest" : "min-w-0 flex-1 text-2xl"} select-none place-items-center rounded-lg border-2 border-[#2d2d52] bg-[#12122a] text-[#e8e8f4] active:bg-[#2d2d52] [touch-action:none]`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onHold();
        stop();
        timers.current.t = setTimeout(() => {
          timers.current.i = setInterval(onHold, 45);
        }, 140);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

export function Demenagement({ best }: { best: number | null }) {
  const board = useRef<HTMLCanvasElement>(null);
  const nextCanvas = useRef<HTMLCanvasElement>(null);
  const [first] = useState(() => newGame(rnd));
  const state = useRef<TruckState>(first);
  const running = useRef(false);
  const [phase, setPhase] = useState<"ready" | "playing" | "over">("ready");
  const [hud, setHud] = useState({ score: 0, lines: 0, next: first.next });
  const { result, submit, reset } = useScore("demenagement");
  useGameLock(phase === "playing");
  const { paused, pausedRef, seconds, toggle, resume } = usePause(phase === "playing");

  const act = useCallback((fn: (s: TruckState) => TruckState) => {
    if (running.current && !pausedRef.current) state.current = fn(state.current);
  }, [pausedRef]);
  const left = useCallback(() => act((s) => move(s, -1)), [act]);
  const right = useCallback(() => act((s) => move(s, 1)), [act]);
  const turn = useCallback(() => act((s) => rotate(s, 1)), [act]);
  const turnBack = useCallback(() => act((s) => rotate(s, -1)), [act]);
  const down = useCallback(() => act((s) => softDrop(s, rnd)), [act]);
  const drop = useCallback(() => act((s) => hardDrop(s, rnd)), [act]);

  const start = useCallback(() => {
    running.current = true;
    setPhase("playing");
  }, []);

  // Keys. A held ◀ ▶ ▼ slides the box again and again on its own (after a short beat, then fast): the keyboard's own
  // repeat is too slow to follow when the game speeds up, so the game does the repeating.
  useEffect(() => {
    const held = new Map<string, { t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>();
    const REPEAT: Record<string, { fn: () => void; every: number }> = {
      ArrowLeft: { fn: left, every: 45 },
      a: { fn: left, every: 45 },
      q: { fn: left, every: 45 },
      ArrowRight: { fn: right, every: 45 },
      d: { fn: right, every: 45 },
      ArrowDown: { fn: down, every: 40 },
      s: { fn: down, every: 40 },
    };
    const release = (key: string) => {
      const h = held.get(key);
      if (!h) return;
      clearTimeout(h.t);
      clearInterval(h.i);
      held.delete(key);
    };
    const releaseAll = () => [...held.keys()].forEach(release);
    const onKey = (e: KeyboardEvent) => {
      const handled = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Enter", "a", "d", "q", "w", "s", "z", "x"].includes(e.key);
      if (!handled) return;
      e.preventDefault();
      if (!running.current) {
        if (phase === "ready" && (e.key === " " || e.key === "Enter") && !e.repeat) start();
        return;
      }
      const rep = REPEAT[e.key];
      if (rep) {
        if (e.repeat || held.has(e.key)) return; // our own repeat is running
        rep.fn();
        const h: { t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> } = {};
        h.t = setTimeout(() => {
          h.i = setInterval(rep.fn, rep.every);
        }, 140);
        held.set(e.key, h);
      } else if (e.repeat) return;
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "x") turn();
      else if (e.key === "z") turnBack();
      else if (e.key === "Enter") drop();
    };
    const onUp = (e: KeyboardEvent) => release(e.key);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      releaseAll();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", releaseAll);
    };
  }, [phase, start, left, right, turn, turnBack, down, drop]);

  // Gravity at the level's pace; every frame is drawn.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      acc += Math.min(100, now - last);
      last = now;
      if (running.current && !pausedRef.current) {
        const delay = fallDelay(state.current.lines);
        while (acc >= delay && state.current.alive) {
          acc -= delay;
          state.current = tick(state.current, rnd);
        }
        const s = state.current;
        setHud((h) => (h.score === s.score && h.lines === s.lines && h.next === s.next ? h : { score: s.score, lines: s.lines, next: s.next }));
        if (!s.alive) {
          running.current = false;
          setPhase("over");
          if (s.score > 0) void submit(s.score, { level: levelOf(s.lines), seconds: seconds() });
        }
      } else acc = 0;
      const ctx = board.current?.getContext("2d");
      if (ctx) drawBoard(ctx, state.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [submit, pausedRef, seconds]);

  useEffect(() => {
    const ctx = nextCanvas.current?.getContext("2d");
    if (ctx) drawNext(ctx, hud.next);
  }, [hud.next]);

  // On the screen: a tap turns the box, a drag slides it one column per cell, a drag down pushes it.
  const touch = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]!;
    touch.current = { x: t.clientX, y: t.clientY, t: Date.now(), moved: false };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const g = touch.current;
    if (!g) return;
    const t = e.touches[0]!;
    const cell = e.currentTarget.getBoundingClientRect().width / COLS;
    while (t.clientX - g.x >= cell) {
      right();
      g.x += cell;
      g.moved = true;
    }
    while (g.x - t.clientX >= cell) {
      left();
      g.x -= cell;
      g.moved = true;
    }
    while (t.clientY - g.y >= cell) {
      down();
      g.y += cell;
      g.moved = true;
    }
  };
  const onTouchEnd = () => {
    const g = touch.current;
    touch.current = null;
    if (g && !g.moved && Date.now() - g.t < 250) turn();
  };

  function again() {
    state.current = newGame(rnd);
    running.current = false;
    resume();
    setHud({ score: 0, lines: 0, next: state.current.next });
    reset();
    setPhase("ready");
  }

  const level = levelOf(hud.lines);
  return (
    <div className="bg-black pb-3">
      <div className="flex items-center justify-between gap-3 px-4 pt-2 text-2xl uppercase tracking-widest text-[#7fb2ff]">
        <span className="whitespace-nowrap">
          Score <span className="tabular-nums text-[#e8e8f4]">{hud.score}</span>
        </span>
        <span className="text-xl">
          <HiLine best={best} score={hud.score} />
        </span>
      </div>
      <div className="mt-2 flex items-start justify-center gap-3 px-3">
        <div
          className="relative"
          style={{ height: "min(40vh, 560px)", aspectRatio: "1 / 2", touchAction: "none" }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <canvas ref={board} width={COLS * CELL} height={ROWS * CELL} className="block h-full w-full border-2 border-[#7fb2ff]" aria-label="Le bulletin" />
          {phase === "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 p-2 text-center">
              <p className="text-2xl uppercase tracking-widest text-[#e8e8f4]">C’est le 25 : on clôture</p>
              <button type="button" onClick={start} className="min-h-12 rounded-md border-2 border-[#7fb2ff] px-5 text-2xl uppercase tracking-widest text-[#7fb2ff] hover:bg-[#7fb2ff]/15" style={{ textShadow: "0 0 8px #7fb2ff" }}>
                Lancer
              </button>
              <p className="text-lg text-[#8a8aa8]">ou Entrée</p>
            </div>
          )}
          <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
          {phase === "over" && (
            <Curtain title="Paie en retard" lines={[`${hud.score} points`, `${hud.lines} bulletin${hud.lines > 1 ? "s" : ""} validé${hud.lines > 1 ? "s" : ""}`]} onAgain={again}>
              <Banner result={result} />
            </Curtain>
          )}
        </div>
        <div className="flex w-20 flex-col gap-2 text-lg uppercase tracking-widest text-[#8a8aa8]">
          <div>
            <p>Suivante</p>
            <canvas ref={nextCanvas} width={4 * NEXT_CELL} height={4 * NEXT_CELL} className="mt-1 block rounded border-2 border-[#2d2d52] bg-[#fbfaf5]" aria-label="Ligne suivante" />
          </div>
          <p>
            Bulletins
            <span className="block text-3xl tabular-nums text-[#e8e8f4]" data-testid="demenagement-lines">
              {hud.lines}
            </span>
          </p>
          <p>
            Niveau
            <span className="block text-3xl tabular-nums text-[#e8e8f4]">{level}</span>
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2 px-3" aria-label="Commandes" onContextMenu={(e) => e.preventDefault()}>
        <div className="flex gap-2 md:hidden">
          <Hold onHold={left} label="Gauche">
            ◀
          </Hold>
          <Hold onHold={down} label="Descendre">
            ▼
          </Hold>
          <Hold onHold={right} label="Droite">
            ▶
          </Hold>
          <Hold onHold={turn} label="Tourner">
            ⟳
          </Hold>
        </div>
        <div className="flex items-center gap-2">
          <PauseButton show={phase === "playing"} paused={paused} onToggle={toggle} />
          <div className="flex-1 md:hidden">
            <Hold onHold={drop} label="Lâcher" wide>
              Lâcher
            </Hold>
          </div>
        </div>
      </div>
    </div>
  );
}
