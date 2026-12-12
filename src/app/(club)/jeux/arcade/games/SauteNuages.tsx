"use client";

import { useEffect, useRef, useState } from "react";
import { H, HALF, W, metres, newRun, step, type Run } from "@/modules/arcade/domain/saute-nuages";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const rnd = () => Math.random();
const KIND_COLOR = { solid: "#29e0ff", moving: "#c04dff", fragile: "#8a8aa8", spring: "#ffcc29" } as const;

function draw(ctx: CanvasRenderingContext2D, r: Run) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, W, H);
  const sy = (y: number) => H - (y - r.cam);
  for (const c of r.clouds) {
    const col = KIND_COLOR[c.kind];
    const y = sy(c.y);
    ctx.fillStyle = col;
    ctx.globalAlpha = c.kind === "fragile" ? 0.5 : 1;
    ctx.beginPath();
    ctx.roundRect(c.x - c.w / 2, y, c.w, 10, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (c.kind === "spring") {
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        ctx.moveTo(c.x - 7, y - 3 - k * 4);
        ctx.lineTo(c.x + 7, y - 5 - k * 4);
      }
      ctx.stroke();
    }
  }
  for (const it of r.items) {
    const x = it.x;
    const y = sy(it.y);
    if (it.kind === "star") {
      ctx.fillStyle = "#ffcc29";
      ctx.shadowColor = "#ffcc29";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rad = k % 2 ? 5 : 11;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.shadowColor = "#ff3ec9";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#ff3ec9";
      ctx.fillRect(x - 11, y - 8, 22, 6); // the cap
      ctx.fillRect(x - 1.5, y - 14, 3, 6);
      ctx.fillRect(x - 12 + Math.sin(performance.now() / 40) * 4, y - 16, 24 - Math.abs(Math.sin(performance.now() / 40)) * 8, 2.5); // the propeller
    }
    ctx.shadowBlur = 0;
  }
  for (const st of r.storms) {
    const x = st.x;
    const y = sy(st.y);
    ctx.shadowColor = "#c04dff";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#3a2a6a";
    ctx.beginPath();
    ctx.ellipse(x, y, 28, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 14, y + 4, 14, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 14, y + 4, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffcc29";
    ctx.beginPath(); // a lightning bolt
    ctx.moveTo(x + 2, y + 6);
    ctx.lineTo(x - 5, y + 18);
    ctx.lineTo(x, y + 18);
    ctx.lineTo(x - 3, y + 28);
    ctx.lineTo(x + 8, y + 14);
    ctx.lineTo(x + 2, y + 14);
    ctx.fill();
  }
  // The hopper: a rounded neon block with two eyes, drawn again on the other side when it wraps.
  const py = sy(r.y);
  for (const px of [r.x, r.x - W - HALF * 2, r.x + W + HALF * 2]) {
    if (px < -HALF || px > W + HALF) continue;
    ctx.shadowColor = "#39ffb0";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#39ffb0";
    ctx.beginPath();
    ctx.roundRect(px - HALF, py - 30, HALF * 2, 30, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#05050a";
    const look = r.vy > 0 ? -2 : 1;
    ctx.fillRect(px - 8, py - 22, 5, 7);
    ctx.fillRect(px + 3, py - 22, 5, 7);
    ctx.fillStyle = "#fff";
    ctx.fillRect(px - 7, py - 21 + look, 2, 3);
    ctx.fillRect(px + 4, py - 21 + look, 2, 3);
    if (r.boost > 0) {
      ctx.fillStyle = "#ff3ec9";
      ctx.fillRect(px - 10, py - 34, 20, 4);
      ctx.fillRect(px - 14 + Math.sin(performance.now() / 40) * 4, py - 38, 28 - Math.abs(Math.sin(performance.now() / 40)) * 8, 2.5);
    }
  }
}

export function SauteNuages({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>(newRun(rnd));
  const input = useRef<{ dir: number; target: number | null }>({ dir: 0, target: null });
  const keys = useRef({ left: false, right: false });
  const bar = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const shown = useRef({ m: 0, over: false });
  const [hud, setHud] = useState({ m: 0, over: false });
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);
  const { result, submit, reset } = useScore("saute-nuages");
  useGameLock(started && !hud.over);
  const { paused, pausedRef, toggle, resume } = usePause(started && !hud.over);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const r = run.current;
      if (startedRef.current && !pausedRef.current) {
        input.current.dir = (keys.current.right ? 1 : 0) - (keys.current.left ? 1 : 0);
        step(r, dt, input.current, rnd);
      }
      const m = metres(r);
      const over = !r.alive;
      if (m !== shown.current.m || over !== shown.current.over) {
        if (over && !shown.current.over && m > 0) void submit(m, { seconds: Math.round(r.t) });
        shown.current = { m, over };
        setHud(shown.current);
      }
      // The thumb on the bar shows where the hopper is.
      if (thumb.current) thumb.current.style.left = `${Math.max(0, Math.min(100, (r.x / W) * 100))}%`;
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, r);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const begin = () => {
      startedRef.current = true;
      setStarted(true);
    };
    const down = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.key === "ArrowLeft" || e.key === "q" || e.key === "a") keys.current.left = true;
      else if (e.key === "ArrowRight" || e.key === "d") keys.current.right = true;
      else return;
      input.current.target = null;
      begin();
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

  // The mouse over the screen, or a thumb on the bar underneath: the hopper heads for that spot, and only while it is there.
  const aim = (clientX: number, from: HTMLElement | null = canvas.current) => {
    if (pausedRef.current) return;
    const rect = from?.getBoundingClientRect();
    if (!rect || !rect.width) return;
    input.current.target = Math.max(0, Math.min(W, ((clientX - rect.left) / rect.width) * W));
    if (!startedRef.current) {
      startedRef.current = true;
      setStarted(true);
    }
  };

  function again() {
    run.current = newRun(rnd);
    input.current = { dir: 0, target: null };
    startedRef.current = false;
    setStarted(false);
    shown.current = { m: 0, over: false };
    setHud(shown.current);
    resume();
    reset();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#39ffb0]">
        <span className="whitespace-nowrap">
          Hauteur <span className="tabular-nums text-[#e8e8f4]">{hud.m}</span> m
        </span>
        <span className="text-xl">
          <HiLine best={best} score={hud.m} unit="m" />
        </span>
      </div>
      <div className="relative" style={{ touchAction: "none" }}>
        <canvas
          ref={canvas}
          width={W}
          height={H}
          className="block w-full"
          aria-label="Écran du saute-nuages"
          onMouseMove={(e) => aim(e.clientX)}
        />
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!started && !hud.over && <p className="pointer-events-none absolute inset-x-0 bottom-24 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Glisse le pouce sur la barre</p>}
        {hud.over && (
          <Curtain title="Tu es tombé !" lines={[`${hud.m} mètres`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <div
        ref={bar}
        role="slider"
        aria-label="Barre de déplacement"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={50}
        className="relative mx-auto mt-3 h-16 w-full max-w-[420px] select-none overflow-hidden rounded-xl border-2 border-[#2d2d52] bg-[#0b0b1c] [touch-action:none]"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          aim(e.clientX, e.currentTarget);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) aim(e.clientX, e.currentTarget);
        }}
        onPointerUp={() => (input.current.target = null)}
        onPointerCancel={() => (input.current.target = null)}
      >
        <div className="pointer-events-none absolute inset-x-4 top-1/2 h-1 -translate-y-1/2 rounded bg-[#2d2d52]" />
        <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-[#39ffb0]/70">◀</span>
        <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xl text-[#39ffb0]/70">▶</span>
        <div ref={thumb} className="pointer-events-none absolute top-1/2 h-11 w-14 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-[#39ffb0] bg-[#39ffb0]/20 shadow-[0_0_12px_#39ffb0]" style={{ left: "50%" }} />
      </div>
      <PadRow left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />} />
    </div>
  );
}
