"use client";

import { useEffect, useRef, useState } from "react";
import { BALL_R, H, PADDLE_H, PADDLE_W, PADDLE_Y, W, advance, launch, movePaddle, newGame, type BreakoutState } from "@/modules/arcade/domain/breakout";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const BRICK_W = W / 9;
const BRICK_H = 16;

function draw(ctx: CanvasRenderingContext2D, s: BreakoutState) {
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, W, H);
  for (const b of s.bricks) {
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = b.hp > 1 ? "#e8e8f4" : b.color;
    ctx.fillRect(b.x + 1.5, b.y + 1.5, BRICK_W - 3, BRICK_H - 3);
    if (b.hp > 1) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x + 4, b.y + 4, BRICK_W - 8, BRICK_H - 8);
    }
  }
  ctx.shadowColor = "#29e0ff";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#29e0ff";
  ctx.fillRect(s.paddleX - PADDLE_W / 2, PADDLE_Y, PADDLE_W, PADDLE_H);
  ctx.shadowColor = "#fff";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(s.ball.x, s.ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

export function Breakout({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<BreakoutState>(newGame());
  const keys = useRef({ left: false, right: false });
  const shown = useRef({ score: 0, lives: 3, level: 1, stuck: true, over: false });
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, stuck: true, over: false });
  const { result, submit, reset } = useScore("casse-briques");
  const [launched, setLaunched] = useState(false);
  useGameLock(launched && !hud.over);
  const { paused, pausedRef, toggle, resume } = usePause(launched && !hud.over);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let s = state.current;
      const k = keys.current;
      if (!pausedRef.current) {
        if (k.left !== k.right) s = movePaddle(s, s.paddleX + (k.right ? 420 : -420) * dt);
        s = advance(s, dt);
        state.current = s;
      }
      // The page's own numbers change rarely: only then do we re-render.
      const next = { score: s.score, lives: s.lives, level: s.level, stuck: s.ball.stuck, over: s.status === "over" };
      const cur = shown.current;
      if (next.score !== cur.score || next.lives !== cur.lives || next.level !== cur.level || next.stuck !== cur.stuck || next.over !== cur.over) {
        if (next.over && !cur.over && next.score > 0) void submit(next.score);
        shown.current = next;
        setHud(next);
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, s);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.key === "ArrowLeft" || e.key === "q" || e.key === "a") keys.current.left = true;
      else if (e.key === "ArrowRight" || e.key === "d") keys.current.right = true;
      else if (e.key === " " || e.key === "ArrowUp") {
        setLaunched(true);
        state.current = launch(state.current, Math.random);
      }
      else return;
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "q" || e.key === "a") keys.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d") keys.current.right = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [submit, pausedRef]);

  // Mouse and finger drive the paddle; a press launches the ball.
  const aim = (clientX: number) => {
    if (pausedRef.current) return;
    const r = canvas.current?.getBoundingClientRect();
    if (!r) return;
    state.current = movePaddle(state.current, ((clientX - r.left) / r.width) * W);
  };
  const fire = () => {
    if (pausedRef.current) return;
    setLaunched(true);
    state.current = launch(state.current, Math.random);
  };

  function again() {
    setLaunched(false);
    resume();
    state.current = newGame();
    shown.current = { score: 0, lives: 3, level: 1, stuck: true, over: false };
    setHud(shown.current);
    reset();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#ff3ec9]">
        <span className="whitespace-nowrap">
          Score <span className="tabular-nums text-[#e8e8f4]">{hud.score}</span>
        </span>
        <span className="text-xl">
          <HiLine best={best} score={hud.score} />
        </span>
        <span aria-label={`${hud.lives} vies`}>{"♥".repeat(Math.max(0, hud.lives))}</span>
        <span>
          Niv. <span className="text-[#e8e8f4]">{hud.level}</span>
        </span>
      </div>
      <div className="relative" style={{ touchAction: "none" }}>
        <canvas
          ref={canvas}
          width={W}
          height={H}
          className="block w-full cursor-none"
          aria-label="Écran du casse-briques"
          onMouseMove={(e) => aim(e.clientX)}
          onTouchMove={(e) => aim(e.touches[0]!.clientX)}
          onTouchStart={(e) => {
            aim(e.touches[0]!.clientX);
            fire();
          }}
          onClick={fire}
        />
        <PauseCurtain paused={paused} onResume={resume} />
        {!hud.over && hud.stuck && <p className="pointer-events-none absolute inset-x-0 bottom-16 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Touche l&apos;écran ou espace pour lancer</p>}
        {hud.over && (
          <Curtain title="Game over" lines={[`${hud.score} points`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow left={<PauseButton show={launched && !hud.over} paused={paused} onToggle={toggle} />} />
    </div>
  );
}
