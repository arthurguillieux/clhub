"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COLS, ROWS, newSnake, step, stepDelay, turn, type Dir, type SnakeState } from "@/modules/arcade/domain/snake";
import { Banner, Curtain, DPad, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const CELL = 24;
const GREEN = "#39ffb0";

function draw(ctx: CanvasRenderingContext2D, s: SnakeState) {
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
  ctx.strokeStyle = "rgba(57,255,176,0.07)";
  ctx.lineWidth = 1;
  for (let i = 1; i < COLS; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, ROWS * CELL);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(COLS * CELL, i * CELL);
    ctx.stroke();
  }
  // apple
  ctx.shadowColor = "#ff3ec9";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ff3ec9";
  ctx.beginPath();
  ctx.arc(s.apple.x * CELL + CELL / 2, s.apple.y * CELL + CELL / 2, CELL * 0.36, 0, Math.PI * 2);
  ctx.fill();
  // snake
  ctx.shadowColor = GREEN;
  s.body.forEach((p, i) => {
    ctx.shadowBlur = i === 0 ? 20 : 8;
    ctx.fillStyle = i === 0 ? "#b8ffe4" : GREEN;
    ctx.fillRect(p.x * CELL + 2, p.y * CELL + 2, CELL - 4, CELL - 4);
  });
  ctx.shadowBlur = 0;
}

export function Snake({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<SnakeState>(newSnake(Math.random));
  const running = useRef(false);
  const [phase, setPhase] = useState<"ready" | "playing" | "over">("ready");
  const [score, setScore] = useState(0);
  const { result, submit, reset } = useScore("serpent");
  useGameLock(phase === "playing");
  const { paused, pausedRef, seconds, toggle, resume } = usePause(phase === "playing");

  const redraw = useCallback(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) draw(ctx, state.current);
  }, []);

  const press = useCallback(
    (dir: Dir) => {
      if (pausedRef.current) return;
      if (!running.current) {
        if (phase === "over") return;
        running.current = true;
        setPhase("playing");
      }
      state.current = turn(state.current, dir);
    },
    [phase, pausedRef],
  );

  // Keys.
  useEffect(() => {
    const map: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", z: "up", q: "left" };
    const onKey = (e: KeyboardEvent) => {
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      press(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  // The game loop: steps at the snake's pace, draws every frame.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      acc += now - last;
      last = now;
      if (running.current && !pausedRef.current) {
        const delay = stepDelay(state.current.eaten);
        while (acc >= delay) {
          acc -= delay;
          const before = state.current.score;
          state.current = step(state.current, Math.random);
          if (state.current.score !== before) setScore(state.current.score);
          if (!state.current.alive) {
            running.current = false;
            setPhase("over");
            if (state.current.score > 0) void submit(state.current.score, { seconds: seconds() });
            break;
          }
        }
      } else acc = 0;
      redraw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [redraw, submit, pausedRef, seconds]);

  // Swipes on the screen.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]!;
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const t = e.touches[0]!;
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    touch.current = { x: t.clientX, y: t.clientY };
  };

  function again() {
    state.current = newSnake(Math.random);
    running.current = false;
    resume();
    setScore(0);
    reset();
    setPhase("ready");
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#39ffb0]">
        <span className="whitespace-nowrap">
          Score <span className="tabular-nums text-[#e8e8f4]" data-testid="snake-score">{score}</span>
        </span>
        <span className="text-xl">
          <HiLine best={best} score={score} />
        </span>
      </div>
      <div className="relative" onTouchStart={onTouchStart} onTouchMove={onTouchMove} style={{ touchAction: "none" }}>
        <canvas ref={canvas} width={COLS * CELL} height={ROWS * CELL} className="block w-full border-4 border-[#e8e8f4]/85" aria-label="Écran du serpent" />
        {phase === "ready" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4 text-center">
            <p className="animate-pulse text-3xl uppercase tracking-widest text-[#e8e8f4]">Appuie sur une flèche</p>
          </div>
        )}
        <PauseCurtain paused={paused} onResume={resume} />
        {phase === "over" && (
          <Curtain title="Game over" lines={[`${score} points`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow left={<PauseButton show={phase === "playing"} paused={paused} onToggle={toggle} />}>
        <DPad onDir={press} />
      </PadRow>
    </div>
  );
}
