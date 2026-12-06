"use client";

import { useEffect, useRef, useState } from "react";
import { DUCK, STAND, W, X, duck, isNight, jump, metres, newRun, step, type Run } from "@/modules/arcade/domain/dindon";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const rnd = () => Math.random();
const COLORS = { log: "#ff7a29", bush: "#39ffb0", goose: "#ff3ec9" } as const;

/** The empty strip behind the turkey isn't shown: everything is drawn bigger, and one sees as far ahead as before. */
const LEFT = 30;
const VIEW = W - LEFT;

/** A number from 0 to 1 that never changes for a given tree, cloud or star. */
const fixed = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The countryside behind him, the far slower than the near. */
function drawScenery(ctx: CanvasRenderingContext2D, r: Run, h: number, ground: number, night: boolean) {
  if (night) {
    ctx.fillStyle = "#e8e8f4";
    for (let i = 0; i < 46; i++) {
      ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(r.t * 1.5 + i));
      const size = fixed(i + 300) > 0.8 ? 2 : 1.2;
      ctx.fillRect(LEFT + fixed(i) * VIEW, fixed(i + 100) * ground * 0.7, size, size);
    }
    ctx.globalAlpha = 1;
  }
  // Things that come back along the road: `gap` apart, `speed` of the turkey's own.
  const along = (gap: number, speed: number, one: (x: number, n: number) => void) => {
    const off = r.dist * speed;
    for (let n = Math.floor((off - gap) / gap); n * gap - off < W + gap; n++) one(n * gap - off, n);
  };
  ctx.fillStyle = night ? "rgba(90,90,150,0.22)" : "rgba(255,180,220,0.2)";
  along(190, 0.04, (x, n) => {
    const y = ground * (0.12 + fixed(n + 40) * 0.4);
    const s = 0.8 + fixed(n + 70) * 0.7;
    ctx.beginPath();
    ctx.ellipse(x, y, 34 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 16 * s, y - 7 * s, 18 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  const hills = (speed: number, base: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(LEFT, ground);
    for (let x = LEFT; x <= W + 8; x += 8) {
      const at = x + r.dist * speed;
      ctx.lineTo(x, ground - base - height * (0.5 + 0.3 * Math.sin(at / 83) + 0.2 * Math.sin(at / 37)));
    }
    ctx.lineTo(W + 8, ground);
    ctx.fill();
  };
  hills(0.06, h * 0.12, h * 0.16, night ? "#10102a" : "#3a1a5e");
  // The farm he ran away from, its oven lit.
  along(1150, 0.12, (start) => {
    const x = start + 150;
    const y = ground - h * 0.09;
    ctx.fillStyle = night ? "#1c1c3a" : "#1c0c34";
    ctx.fillRect(x, y - 30, 48, 60);
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 30);
    ctx.lineTo(x + 24, y - 54);
    ctx.lineTo(x + 54, y - 30);
    ctx.fill();
    ctx.fillRect(x + 36, y - 60, 7, 24);
    ctx.fillStyle = "#ffb347";
    ctx.fillRect(x + 10, y - 20, 10, 10);
    ctx.fillRect(x + 28, y - 20, 10, 10);
  });
  hills(0.12, h * 0.02, h * 0.11, night ? "#0c1826" : "#2b1650");
  ctx.fillStyle = night ? "#0a2420" : "#1f2150";
  along(58, 0.3, (x, n) => {
    if (fixed(n) < 0.3) return;
    const tall = 34 + fixed(n + 20) * 42;
    for (let k = 0; k < 3; k++) {
      const top = ground - tall + k * tall * 0.24;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + 9 + k * 4, top + tall * 0.5);
      ctx.lineTo(x - 9 - k * 4, top + tall * 0.5);
      ctx.fill();
    }
  });
}

/** `k`: the canvas's pixels for one of the game's. The height is whatever the screen gives: more of it is more sky and more field. */
function draw(ctx: CanvasRenderingContext2D, r: Run, k: number) {
  const H = ctx.canvas.height / k;
  const ground = Math.round(H * 0.76);
  ctx.setTransform(k, 0, 0, k, -LEFT * k, 0);
  ctx.shadowBlur = 0;
  // Day and night swap every 600 m.
  const night = isNight(r);
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, night ? "#05050a" : "#1a0f3a");
  sky.addColorStop(1, night ? "#14143a" : "#8a2a62");
  ctx.fillStyle = sky;
  ctx.fillRect(LEFT, 0, VIEW, H);
  ctx.fillStyle = night ? "#e8e8f4" : "#ffcc29";
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 16 * k;
  ctx.beginPath();
  ctx.arc(W + 30 - ((r.dist / 40 + 100) % (VIEW + 60)), H * 0.2, night ? 17 : 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  drawScenery(ctx, r, H, ground, night);
  // The field under the road.
  const field = ctx.createLinearGradient(0, ground, 0, H);
  field.addColorStop(0, night ? "#0a1420" : "#241040");
  field.addColorStop(1, "#05050a");
  ctx.fillStyle = field;
  ctx.fillRect(LEFT, ground, VIEW, H - ground);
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
      ctx.shadowBlur = 12 * k;
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = "#ff4d5e";
      ctx.shadowColor = "#ff4d5e";
      ctx.shadowBlur = 12 * k;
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
  // The road scrolls under the turkey, the furrows nearer to us faster.
  ctx.strokeStyle = "#29e0ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(LEFT, ground + 0.5);
  ctx.lineTo(W, ground + 0.5);
  ctx.stroke();
  for (let row = 0, y = ground + 8; y < H; row++, y += 8 + row * 6) {
    const gap = 40 + row * 26;
    ctx.strokeStyle = `rgba(41,224,255,${Math.max(0.1, 0.35 - row * 0.05)})`;
    ctx.beginPath();
    for (let x = LEFT - ((r.dist * (1 + row * 0.18)) % gap); x < W; x += gap) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14 + row * 9, y);
    }
    ctx.stroke();
  }
  for (const o of r.obstacles) {
    ctx.fillStyle = COLORS[o.kind];
    ctx.shadowColor = COLORS[o.kind];
    ctx.shadowBlur = 8 * k;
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
  ctx.shadowBlur = (r.rage > 0 ? 22 : 10) * k;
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
      const el = canvas.current;
      const ctx = el?.getContext("2d");
      if (el && ctx && el.clientWidth) {
        // As many pixels as the screen has, whatever size the cabinet is given.
        const density = Math.min(2, window.devicePixelRatio || 1);
        const [w, h] = [Math.round(el.clientWidth * density), Math.round(el.clientHeight * density)];
        if (el.width !== w || el.height !== h) {
          el.width = w;
          el.height = h;
        }
        draw(ctx, r, w / VIEW);
      }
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
        {/* On a phone, all the height the buttons leave; on a computer, a wide screen. */}
        <canvas ref={canvas} className="block h-[clamp(260px,calc(100svh-270px),600px)] w-full md:aspect-[450/275] md:h-auto" aria-label="Écran du dindon" />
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
