"use client";

import { useEffect, useRef, useState } from "react";
import { DUCK, GROUND, H, STAND, W, X, duck, isNight, jump, metres, newRun, step, type Run } from "@/modules/arcade/domain/dindon";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const rnd = () => Math.random();
const COLORS = { log: "#ff7a29", bush: "#39ffb0", goose: "#ff3ec9" } as const;

function draw(ctx: CanvasRenderingContext2D, r: Run) {
  ctx.shadowBlur = 0;
  // Day and night swap every 600 m.
  const night = isNight(r);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, night ? "#05050a" : "#1a0f3a");
  sky.addColorStop(1, night ? "#0a0a1c" : "#4a1a5a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = night ? "#e8e8f4" : "#ffcc29";
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(380 - ((r.dist / 40) % 440), 36, night ? 11 : 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  const ground = H - GROUND;
  // The treats and the corn.
  for (const it of r.items) {
    const x = it.x;
    const y = ground - it.y;
    if (it.kind === "corn") {
      ctx.fillStyle = "#ffcc29";
      ctx.beginPath();
      ctx.ellipse(x, y, 3.5, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (it.kind === "egg") {
      ctx.fillStyle = "#ffe9a0";
      ctx.shadowColor = "#ffcc29";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = "#ff4d5e";
      ctx.shadowColor = "#ff4d5e";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 5);
      ctx.quadraticCurveTo(x + 4, y - 9, x + 9, y + 7);
      ctx.quadraticCurveTo(x - 4, y + 4, x - 7, y - 5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#39ffb0";
      ctx.fillRect(x - 9, y - 8, 4, 3);
    }
  }
  // The road scrolls under the turkey.
  ctx.strokeStyle = "#29e0ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, ground + 0.5);
  ctx.lineTo(W, ground + 0.5);
  ctx.stroke();
  ctx.strokeStyle = "rgba(41,224,255,0.35)";
  for (let x = -(r.dist % 40); x < W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, ground + 8);
    ctx.lineTo(x + 14, ground + 8);
    ctx.stroke();
  }
  for (const o of r.obstacles) {
    ctx.fillStyle = COLORS[o.kind];
    ctx.shadowColor = COLORS[o.kind];
    ctx.shadowBlur = 8;
    const top = ground - o.y - o.h;
    if (o.kind === "goose") {
      const flap = Math.sin(r.t * 18) > 0 ? -8 : 6;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top + o.h / 2, o.w / 2, o.h / 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(o.x + 6, top + 8);
      ctx.lineTo(o.x + o.w / 2, top + flap);
      ctx.lineTo(o.x + o.w - 6, top + 8);
      ctx.fill();
    } else if (o.kind === "log") {
      ctx.beginPath();
      ctx.roundRect(o.x, top, o.w, o.h, 6);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(o.x, ground);
      ctx.lineTo(o.x + o.w / 2, top);
      ctx.lineTo(o.x + o.w, ground);
      ctx.fill();
    }
  }
  // The turkey: a round body, a head with a red wattle, two legs that run while it's on the ground.
  const h = r.ducking ? DUCK : STAND;
  const feet = ground - r.y;
  ctx.shadowColor = r.rage > 0 ? "#ff4d5e" : "#ffcc29";
  ctx.shadowBlur = r.rage > 0 ? 22 : 10;
  ctx.fillStyle = r.rage > 0 && Math.floor(r.t * 14) % 2 ? "#ff9a5a" : "#ffcc29";
  if (r.shield) {
    ctx.strokeStyle = "#ffe9a0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X, feet - h / 2 - 4, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(X, feet - h / 2 - 4, 17, r.ducking ? 9 : 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff4d5e";
  const headY = r.ducking ? feet - 14 : feet - h + 2;
  ctx.beginPath();
  ctx.arc(X + 14, headY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(X + 18, headY, 3, 7);
  ctx.fillStyle = "#05050a";
  ctx.fillRect(X + 15, headY - 3, 2, 2);
  ctx.fillStyle = "#ff7a29";
  ctx.fillRect(X + 19, headY - 2, 5, 2);
  ctx.strokeStyle = "#ff7a29";
  ctx.lineWidth = 3;
  const leg = r.y > 0 ? 0 : Math.sin(r.t * 22) * 6;
  ctx.beginPath();
  ctx.moveTo(X - 5, feet - 6);
  ctx.lineTo(X - 5 + leg, feet);
  ctx.moveTo(X + 5, feet - 6);
  ctx.lineTo(X + 5 - leg, feet);
  ctx.stroke();
}

export function Dindon({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>(newRun());
  const startedRef = useRef(false);
  const shown = useRef({ m: 0, over: false });
  const [hud, setHud] = useState({ m: 0, over: false });
  const [started, setStarted] = useState(false);
  const { result, submit, reset } = useScore("dindon");
  useGameLock(started && !hud.over);
  const { paused, pausedRef, toggle, resume } = usePause(started && !hud.over);

  const begin = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      setStarted(true);
    }
  };
  const hop = () => {
    if (pausedRef.current) return;
    begin();
    run.current = jump(run.current);
  };
  const crouch = (on: boolean) => {
    if (pausedRef.current && on) return;
    if (on) begin();
    run.current = duck(run.current, on);
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (startedRef.current && !pausedRef.current) run.current = step(run.current, dt, rnd);
      const r = run.current;
      const m = metres(r);
      const over = !r.alive;
      if (m !== shown.current.m || over !== shown.current.over) {
        if (over && !shown.current.over && m > 0) void submit(m, { seconds: Math.round(r.t) });
        shown.current = { m, over };
        setHud(shown.current);
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, r);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "z") hop();
      else if (e.key === "ArrowDown" || e.key === "s") crouch(true);
      else return;
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "s") crouch(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submit, pausedRef]);

  function again() {
    run.current = newRun();
    startedRef.current = false;
    setStarted(false);
    shown.current = { m: 0, over: false };
    setHud(shown.current);
    resume();
    reset();
  }

  const key = "grid h-16 min-w-28 select-none place-items-center rounded-lg border-2 border-[#2d2d52] bg-[#12122a] px-3 text-xl uppercase tracking-widest text-[#e8e8f4] active:bg-[#2d2d52] [touch-action:none]";
  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#ffcc29]">
        <span className="whitespace-nowrap">
          Distance <span className="tabular-nums text-[#e8e8f4]">{hud.m}</span> m
        </span>
        <span className="text-xl">
          <HiLine best={best} score={hud.m} unit="m" />
        </span>
      </div>
      <div className="relative" style={{ touchAction: "none" }} onPointerDown={() => hop()}>
        <canvas ref={canvas} width={W} height={H} className="block w-full" aria-label="Écran du dindon" />
        <PauseCurtain paused={paused} onResume={resume} />
        {!started && !hud.over && <p className="pointer-events-none absolute inset-x-0 top-1/3 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Touche l&apos;écran ou ↑ pour courir</p>}
        {hud.over && (
          <Curtain title="Rattrapé !" lines={[`${hud.m} mètres`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow
        left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />}
        right={
          <button
            type="button"
            className={key}
            onPointerDown={(e) => {
              e.stopPropagation();
              crouch(true);
            }}
            onPointerUp={() => crouch(false)}
            onPointerLeave={() => crouch(false)}
            onPointerCancel={() => crouch(false)}
            onTouchStart={(e) => e.stopPropagation()}
            aria-label="Se baisser"
          >
            ▼ Baisser
          </button>
        }
      >
        <button type="button" className={key} onPointerDown={() => hop()} onTouchStart={(e) => e.stopPropagation()} aria-label="Sauter">
          ▲ Sauter
        </button>
      </PadRow>
    </div>
  );
}
