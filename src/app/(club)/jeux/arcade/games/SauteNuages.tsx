"use client";

import { useEffect, useRef, useState } from "react";
import { H, W, metres, newRun, step, type Run } from "@/modules/arcade/domain/saute-nuages";
import { drawScene } from "./sauteNoel";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const rnd = () => Math.random();
export function SauteNuages({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>(newRun(rnd));
  const input = useRef<{ dir: number; target: number | null }>({ dir: 0, target: null });
  const keys = useRef({ left: false, right: false });
  const bar = useRef<HTMLDivElement>(null);
  const fx = useRef({ landedAt: -1, facing: 1 });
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
        // The keys win while one is held: a mouse resting over the screen must not take the hopper from them.
        const asked = input.current.dir !== 0 ? { dir: input.current.dir, target: null } : input.current;
        const before = { x: r.x, vy: r.vy };
        step(r, dt, asked, rnd);
        if (before.vy < 0 && r.vy > 0) fx.current.landedAt = now;
        const dx = r.x - before.x;
        if (Math.abs(dx) > 0.3 && Math.abs(dx) < 100) fx.current.facing = dx > 0 ? 1 : -1;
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
      if (ctx) drawScene(ctx, r, { squash: Math.max(0, 1 - (now - fx.current.landedAt) / 140), facing: fx.current.facing, t: now / 1000 });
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
  const aim = (clientX: number, from: HTMLElement | null = canvas.current, start = true) => {
    if (pausedRef.current) return;
    if (!start && !startedRef.current) return;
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
          onMouseMove={(e) => aim(e.clientX, canvas.current, false)}
          onMouseDown={(e) => aim(e.clientX)}
          onMouseLeave={() => (input.current.target = null)}
        />
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!started && !hud.over && <p className="pointer-events-none absolute inset-x-0 bottom-24 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Flèches ou glisse sur la barre</p>}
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
