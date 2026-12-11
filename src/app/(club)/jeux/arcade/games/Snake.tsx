"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COLS, ROWS, newSnake, step, stepDelay, turn, type Dir, type SnakeState } from "@/modules/arcade/domain/snake";
import { Banner, Curtain, DPad, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const CELL = 24;
const INK = "#1b1412";
const GREEN = "#2f6b4f";
const RED = "#b8282e";
const GOLD = "#e8b341";
const SIDE = COLS * CELL;

/** An old-school rose, as on a tattoo parlour's wall. */
function rose(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.fillStyle = GREEN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const a of [0.5, 2.6]) {
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, r * 0.7, r * 0.35, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0.3, 4.4);
  ctx.moveTo(x + r * 0.3, y);
  ctx.arc(x, y, r * 0.3, 0, 4);
  ctx.stroke();
}

/** The boot the snake is named after: a western flash, inked faintly on the skin behind the game. */
function boot(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(SIDE / 2, SIDE / 2);
  ctx.scale(SIDE / 260, SIDE / 260);
  ctx.globalAlpha = 0.16;
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.fillStyle = "#8a4b2a";
  ctx.lineWidth = 5;
  const shape = new Path2D("M-44 -84 Q-14 -66 16 -84 L22 10 Q30 34 66 42 Q90 48 86 66 L22 66 Q6 52 -8 66 L-12 80 L-44 80 L-40 54 Q-50 20 -44 -84Z");
  ctx.fill(shape);
  ctx.stroke(shape);
  ctx.lineWidth = 3;
  ctx.stroke(new Path2D("M-34 -56 Q-14 -30 6 -56 M-34 -36 Q-14 -10 8 -36 M-40 54 L22 66 M-14 -22 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1Z"));
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, s: SnakeState) {
  ctx.fillStyle = "#e8c3a4";
  ctx.fillRect(0, 0, SIDE, SIDE);
  // The grain of the skin.
  ctx.fillStyle = "rgba(140,80,50,0.12)";
  for (let i = 0; i < 260; i++) ctx.fillRect((i * 97 + (i % 7) * 13) % SIDE, (i * 53 + (i % 11) * 29) % SIDE, 2, 2);
  boot(ctx);
  ctx.globalAlpha = 0.5;
  rose(ctx, 26, 26, 11);
  rose(ctx, SIDE - 26, SIDE - 26, 11);
  ctx.globalAlpha = 1;
  // The drop of ink, where the apple was.
  const ax = s.apple.x * CELL + CELL / 2;
  const ay = s.apple.y * CELL + CELL / 2;
  ctx.fillStyle = RED;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(ax, ay - 11);
  ctx.quadraticCurveTo(ax + 9, ay, ax + 8, ay + 3);
  ctx.arc(ax, ay + 3, 8, 0, Math.PI);
  ctx.quadraticCurveTo(ax - 9, ay, ax, ay - 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fillRect(ax - 4, ay + 1, 3, 4);
  // The snake: one inked line through its squares, a green body and yellow scales.
  const at = (p: { x: number; y: number }) => [p.x * CELL + CELL / 2, p.y * CELL + CELL / 2] as const;
  const trace = () => {
    ctx.beginPath();
    s.body.forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p))));
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [width, color] of [[CELL - 2, INK], [CELL - 8, GREEN]] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    trace();
    ctx.stroke();
  }
  ctx.fillStyle = GOLD;
  s.body.forEach((p, i) => {
    if (i === 0) return;
    const [x, y] = at(p);
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  // The head, turned the way it goes: two eyes and a forked tongue.
  const head = s.body[0]!;
  const neck = s.body[1] ?? { x: head.x - 1, y: head.y };
  ctx.save();
  ctx.translate(...at(head));
  ctx.rotate(Math.atan2(head.y - neck.y, head.x - neck.x));
  ctx.strokeStyle = RED;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(18, 0);
  ctx.lineTo(23, -4);
  ctx.moveTo(18, 0);
  ctx.lineTo(23, 4);
  ctx.stroke();
  ctx.fillStyle = GREEN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(2, 0, 13, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (const dy of [-5, 5]) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(4, dy, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(5, dy, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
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
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#e8b341]">
        <span className="whitespace-nowrap">
          Score <span className="tabular-nums text-[#e8e8f4]" data-testid="snake-score">{score}</span>
        </span>
        <span className="text-xl">
          <HiLine best={best} score={score} />
        </span>
      </div>
      <div className="relative" onTouchStart={onTouchStart} onTouchMove={onTouchMove} style={{ touchAction: "none" }}>
        <canvas ref={canvas} width={COLS * CELL} height={ROWS * CELL} className="block w-full border-4 border-[#b8282e]" aria-label="Écran du serpent" />
        {phase === "ready" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4 text-center">
            <p className="animate-pulse text-3xl uppercase tracking-widest text-[#e8e8f4]">Appuie sur une flèche</p>
          </div>
        )}
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {phase === "over" && (
          <Curtain title="Trait raté !" lines={[`${score} points`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow cross left={<PauseButton show={phase === "playing"} paused={paused} onToggle={toggle} />}>
        <DPad onDir={press} />
      </PadRow>
    </div>
  );
}
