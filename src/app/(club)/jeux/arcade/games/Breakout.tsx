"use client";

import { useEffect, useRef, useState } from "react";
import { BALL_R, H, PADDLE_H, PADDLE_Y, POWERS, W, advance, launch, movePaddle, newGame, paddleWidth, type BreakoutState } from "@/modules/arcade/domain/breakout";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const BRICK_W = W / 9;
const rnd = () => Math.random();
const BRICK_H = 16;

/** The bricks, glow included, drawn once into a layer of their own and redrawn only when one breaks:
 * a blur on every brick, sixty times a second, is what made the game stutter on phones. */
const layer: { key: string; canvas: HTMLCanvasElement | null } = { key: "", canvas: null };
function bricksLayer(bricks: BreakoutState["bricks"]): HTMLCanvasElement | null {
  const key = bricks.map((b) => `${b.x},${b.y},${b.hp}`).join("|");
  if (layer.canvas && layer.key === key) return layer.canvas;
  const c = layer.canvas ?? document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  if (!g) return null;
  g.clearRect(0, 0, W, H);
  for (const b of bricks) {
    g.shadowColor = b.color;
    g.shadowBlur = 8;
    g.fillStyle = b.hp > 1 ? "#e8e8f4" : b.color;
    g.fillRect(b.x + 1.5, b.y + 1.5, BRICK_W - 3, BRICK_H - 3);
    if (b.hp > 1) {
      g.fillStyle = b.color;
      g.fillRect(b.x + 4, b.y + 4, BRICK_W - 8, BRICK_H - 8);
    }
  }
  layer.key = key;
  layer.canvas = c;
  return c;
}

function draw(ctx: CanvasRenderingContext2D, s: BreakoutState) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, W, H);
  const bl = bricksLayer(s.bricks);
  if (bl) ctx.drawImage(bl, 0, 0);
  // The capsules falling from broken bricks.
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 13px monospace";
  for (const d of s.drops) {
    const pw = POWERS[d.kind];
    ctx.shadowColor = pw.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#0b0b18";
    ctx.beginPath();
    ctx.roundRect(d.x - 17, d.y - 9, 34, 18, 9);
    ctx.fill();
    ctx.strokeStyle = pw.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = pw.color;
    ctx.fillText(pw.symbol, d.x, d.y + 1);
  }
  const pw = paddleWidth(s);
  const wide = s.effects.wide > 0;
  ctx.shadowColor = wide ? "#39ffb0" : "#29e0ff";
  ctx.shadowBlur = 14;
  ctx.fillStyle = wide ? "#39ffb0" : "#29e0ff";
  ctx.fillRect(s.paddleX - pw / 2, PADDLE_Y, pw, PADDLE_H);
  const fire = s.effects.mega > 0;
  for (const ball of s.balls) {
    ctx.shadowColor = fire ? "#ff7a29" : "#fff";
    ctx.shadowBlur = fire ? 22 : 16;
    ctx.fillStyle = fire ? "#ffcc29" : s.effects.slow > 0 ? "#d7a8ff" : "#fff";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  // Capsules still running, in the screen's corner.
  ctx.textAlign = "left";
  ctx.font = "bold 12px monospace";
  let tagX = 6;
  for (const k of ["wide", "slow", "mega"] as const) {
    if (s.effects[k] <= 0) continue;
    const kind = POWERS[k === "wide" ? "wide" : k === "slow" ? "slow" : "mega"];
    ctx.fillStyle = kind.color;
    const label = `${kind.symbol} ${Math.ceil(s.effects[k])}s`;
    ctx.fillText(label, tagX, 14);
    tagX += ctx.measureText(label).width + 12;
  }
}

export function Breakout({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<BreakoutState>(newGame());
  const keys = useRef({ left: false, right: false });
  const shown = useRef({ score: 0, lives: 3, level: 1, stuck: true, over: false, seconds: 0 });
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, stuck: true, over: false, seconds: 0 });
  const { result, submit, reset } = useScore("casse-briques");
  const [launched, setLaunched] = useState(false);
  useGameLock(launched && !hud.over);
  const { paused, pausedRef, toggle, resume } = usePause(launched && !hud.over && !hud.stuck);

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
        s = advance(s, dt, rnd);
        state.current = s;
      }
      // The page's own numbers change rarely: only then do we re-render.
      const next = { score: s.score, lives: s.lives, level: s.level, stuck: s.stuck, over: s.status === "over", seconds: s.status === "over" ? Math.round(s.seconds) : 0 };
      const cur = shown.current;
      if (next.score !== cur.score || next.lives !== cur.lives || next.level !== cur.level || next.stuck !== cur.stuck || next.over !== cur.over) {
        if (next.over && !cur.over && next.score > 0) void submit(next.score, { level: next.level, seconds: next.seconds });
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
        state.current = launch(state.current, rnd);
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
    state.current = launch(state.current, rnd);
  };

  function again() {
    setLaunched(false);
    resume();
    state.current = newGame();
    shown.current = { score: 0, lives: 3, level: 1, stuck: true, over: false, seconds: 0 };
    setHud(shown.current);
    reset();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#ff3ec9]">
        <span className="whitespace-nowrap">
          Score <span className="tabular-nums text-[#e8e8f4]">{hud.score}</span>
        </span>
        <span aria-label={`${hud.lives} vies`}>{"♥".repeat(Math.max(0, hud.lives))}</span>
        <span>
          Niv. <span className="text-[#e8e8f4]">{hud.level}</span>
        </span>
      </div>
      <p className="bg-black px-4 text-center text-xl">
        <HiLine best={best} score={hud.score} />
      </p>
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
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!hud.over && hud.stuck && <p className="pointer-events-none absolute inset-x-0 bottom-16 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Touche l&apos;écran ou Espace pour lancer</p>}
        {hud.over && (
          <Curtain title="Game over" lines={[`${hud.score} points`, `niveau ${hud.level} · ${Math.floor(hud.seconds / 60)}:${String(hud.seconds % 60).padStart(2, "0")}`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow left={<PauseButton show={launched && !hud.over && !hud.stuck} paused={paused} onToggle={toggle} />} />
    </div>
  );
}
