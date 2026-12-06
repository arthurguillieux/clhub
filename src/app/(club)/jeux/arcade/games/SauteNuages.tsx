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
  }
}

export function SauteNuages({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>(newRun(rnd));
  const input = useRef<{ dir: number; target: number | null }>({ dir: 0, target: null });
  const keys = useRef({ left: false, right: false });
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

  // A finger or the mouse: the hopper heads for it.
  const aim = (clientX: number) => {
    if (pausedRef.current) return;
    const rect = canvas.current?.getBoundingClientRect();
    if (!rect) return;
    input.current.target = ((clientX - rect.left) / rect.width) * W;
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
          onTouchStart={(e) => aim(e.touches[0]!.clientX)}
          onTouchMove={(e) => aim(e.touches[0]!.clientX)}
        />
        <PauseCurtain paused={paused} onResume={resume} />
        {!started && !hud.over && <p className="pointer-events-none absolute inset-x-0 bottom-24 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Glisse le doigt ou touche une flèche</p>}
        {hud.over && (
          <Curtain title="Tu es tombé !" lines={[`${hud.m} mètres`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />} />
    </div>
  );
}
