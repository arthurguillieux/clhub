"use client";

import { useEffect, useRef, useState } from "react";
import { GROUND, H, PIPE_W, R, W, X, flap, newFlight, step, type Flight } from "@/modules/arcade/domain/pigeon";
import { dressGate, snow } from "./pigeonNoel";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const rnd = () => Math.random();
const COLOR = "#29e0ff";

function draw(ctx: CanvasRenderingContext2D, f: Flight) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, W, H);
  // the chimneys
  for (const g of f.gates) {
    ctx.fillStyle = "#14325a";
    ctx.strokeStyle = COLOR;
    ctx.lineWidth = 2;
    ctx.shadowColor = COLOR;
    ctx.shadowBlur = 6;
    ctx.fillRect(g.x, 0, PIPE_W, g.gapY);
    ctx.strokeRect(g.x + 1, -2, PIPE_W - 2, g.gapY + 1);
    ctx.fillRect(g.x, g.gapY + g.gap, PIPE_W, H - GROUND - g.gapY - g.gap);
    ctx.strokeRect(g.x + 1, g.gapY + g.gap, PIPE_W - 2, H - GROUND - g.gapY - g.gap);
    // the rim of each chimney
    ctx.fillStyle = "#1f4d8a";
    ctx.fillRect(g.x - 4, g.gapY - 12, PIPE_W + 8, 12);
    ctx.strokeRect(g.x - 4, g.gapY - 12, PIPE_W + 8, 12);
    ctx.fillRect(g.x - 4, g.gapY + g.gap, PIPE_W + 8, 12);
    ctx.strokeRect(g.x - 4, g.gapY + g.gap, PIPE_W + 8, 12);
  }
  ctx.shadowBlur = 0;
  const t = performance.now() / 1000;
  for (const g of f.gates) dressGate(ctx, g.x, g.gapY, g.gap, t);
  // the roofs
  ctx.fillStyle = "#0b0b18";
  ctx.fillRect(0, H - GROUND, W, GROUND);
  ctx.strokeStyle = "#ff3ec9";
  ctx.beginPath();
  ctx.moveTo(0, H - GROUND + 1);
  ctx.lineTo(W, H - GROUND + 1);
  ctx.stroke();
  snow(ctx, t);
  // the pigeon: a round grey body, a wing that beats, a beak
  const tilt = Math.max(-0.5, Math.min(0.9, f.vy / 700));
  ctx.save();
  ctx.translate(X, f.y);
  ctx.rotate(tilt);
  ctx.shadowColor = "#e8e8f4";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#c9cbe0";
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#8a8aa8";
  const up = f.vy < -100;
  ctx.beginPath();
  ctx.ellipse(-3, up ? -4 : 3, 8, 4, up ? -0.6 : 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff7a29";
  ctx.beginPath();
  ctx.moveTo(R - 1, -2);
  ctx.lineTo(R + 7, 1);
  ctx.lineTo(R - 1, 4);
  ctx.fill();
  ctx.fillStyle = "#05050a";
  ctx.fillRect(4, -6, 3, 3);
  ctx.restore();
}

export function Pigeon({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const flight = useRef<Flight>(newFlight());
  const startedRef = useRef(false);
  const shown = useRef({ score: 0, over: false });
  const [hud, setHud] = useState({ score: 0, over: false });
  const [started, setStarted] = useState(false);
  const { result, submit, reset } = useScore("pigeon");
  useGameLock(started && !hud.over);
  const { paused, pausedRef, toggle, resume } = usePause(started && !hud.over);

  const beat = () => {
    if (pausedRef.current || flight.current.alive === false) return;
    if (!startedRef.current) {
      startedRef.current = true;
      setStarted(true);
    }
    flight.current = flap(flight.current);
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) flight.current = step(flight.current, dt, startedRef.current, rnd);
      const f = flight.current;
      const over = !f.alive;
      if (f.score !== shown.current.score || over !== shown.current.over) {
        if (over && !shown.current.over && f.score > 0) void submit(f.score, { seconds: Math.round(f.t) });
        shown.current = { score: f.score, over };
        setHud(shown.current);
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, f);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "z") {
        e.preventDefault();
        if (!e.repeat) beat();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submit, pausedRef]);

  function again() {
    flight.current = newFlight();
    startedRef.current = false;
    setStarted(false);
    shown.current = { score: 0, over: false };
    setHud(shown.current);
    resume();
    reset();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#29e0ff]">
        <span className="whitespace-nowrap">
          Portes <span className="tabular-nums text-[#e8e8f4]">{hud.score}</span>
        </span>
        <span className="text-xl">
          <HiLine best={best} score={hud.score} unit="portes" />
        </span>
      </div>
      <div className="relative" style={{ touchAction: "none" }} onPointerDown={() => beat()}>
        <canvas ref={canvas} width={W} height={H} className="block w-full" aria-label="Écran du pigeon" />
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!started && !hud.over && <p className="pointer-events-none absolute inset-x-0 top-1/4 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Touche l&apos;écran pour battre des ailes</p>}
        {hud.over && (
          <Curtain title="Patatras !" lines={[`${hud.score} portes franchies`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />}>
        <button type="button" className="grid h-16 min-w-40 select-none place-items-center rounded-lg border-2 border-[#2d2d52] bg-[#12122a] px-4 text-xl uppercase tracking-widest text-[#e8e8f4] active:bg-[#2d2d52] [touch-action:none]" onPointerDown={(e) => { e.stopPropagation(); beat(); }} aria-label="Battre des ailes">
          ▲ Ailes
        </button>
      </PadRow>
    </div>
  );
}
