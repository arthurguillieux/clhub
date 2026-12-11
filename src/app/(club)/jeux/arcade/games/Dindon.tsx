"use client";

import { useEffect, useRef, useState } from "react";
import { DUCK, STAND, W, X, duck, isNight, jump, metres, newRun, step, type Run } from "@/modules/arcade/domain/dindon";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const rnd = () => Math.random();
const COLORS = { log: "#ff7a29", bush: "#39ffb0", goose: "#ff3ec9" } as const;
const BULBS = ["#ff4d5e", "#ffcc29", "#39ffb0", "#29e0ff", "#ff3ec9"] as const;
const ENDINGS = ["Servi à 20 h précises.", "Les marrons l’attendaient.", "La farce était parfaite.", "Rôti, mais avec panache.", "Le four était déjà préchauffé."] as const;
const bulb = (i: number) => BULBS[((i % BULBS.length) + BULBS.length) % BULBS.length]!;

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
    // Northern lights, slowly waving.
    for (const [i, color] of ["#39ffb0", "#29e0ff", "#ff3ec9"].entries()) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.13;
      ctx.lineWidth = 20 - i * 4;
      ctx.beginPath();
      for (let x = LEFT; x <= W + 12; x += 12) ctx.lineTo(x, ground * (0.2 + i * 0.07) + Math.sin(x / 70 + r.t * 0.6 + i * 2) * 14);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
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
  // The village on Christmas Eve: snowy roofs and lit windows.
  along(430, 0.16, (start, n) => {
    for (let i = 0; i < 3; i++) {
      const x = start + i * 31;
      const tall = 22 + fixed(n * 3 + i) * 18;
      const y = ground - h * 0.05;
      ctx.fillStyle = night ? "#1a1a38" : "#22103c";
      ctx.fillRect(x, y - tall, 26, tall + 20);
      ctx.fillStyle = "#dfe8ff";
      ctx.beginPath();
      ctx.moveTo(x - 4, y - tall);
      ctx.lineTo(x + 13, y - tall - 14);
      ctx.lineTo(x + 30, y - tall);
      ctx.fill();
      ctx.fillStyle = fixed(n + i + 9) > 0.35 ? "#ffd27a" : "#7a5a8a";
      ctx.fillRect(x + 5, y - tall + 6, 6, 7);
      ctx.fillRect(x + 16, y - tall + 6, 6, 7);
    }
  });
  // Santa's sleigh crosses the sky now and then.
  const cross = (r.t * 46) % 1500;
  if (cross < VIEW + 160) {
    const x = LEFT - 80 + cross;
    const y = ground * 0.16 + Math.sin(r.t * 2) * 5;
    ctx.fillStyle = night ? "#c9cbe0" : "#12061f";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(x + 22 + i * 16, y - 1, 10, 5);
      ctx.fillRect(x + 30 + i * 16, y - 6, 3, 6);
    }
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 4);
    ctx.quadraticCurveTo(x - 4, y + 9, x + 16, y + 5);
    ctx.lineTo(x + 16, y - 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 4, y - 7, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff4d5e";
    ctx.fillRect(x + 66, y, 3, 3);
  }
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
    // Every other fir is decorated.
    if (n % 2 === 0) {
      for (let k = 0; k < 7; k++) {
        ctx.fillStyle = bulb(n + k);
        ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(r.t * 2.5 + k + n));
        ctx.fillRect(x + (fixed(n * 7 + k) - 0.5) * (6 + k * 3), ground - tall + 8 + k * tall * 0.11, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffcc29";
      ctx.fillRect(x - 2.5, ground - tall - 4, 5, 5);
    }
    ctx.fillStyle = night ? "#0a2420" : "#1f2150";
  });
}

/** Snow in two depths, drifting; behind him it is fine, in front it is thick. */
function drawSnow(ctx: CanvasRenderingContext2D, r: Run, h: number, near: boolean) {
  const count = near ? 26 : 60;
  ctx.fillStyle = "#e8f2ff";
  ctx.globalAlpha = near ? 0.85 : 0.45;
  for (let i = 0; i < count; i++) {
    const n = i + (near ? 500 : 800);
    const fall = (near ? 55 : 28) + fixed(n) * 20;
    const y = (fixed(n + 1) * h + r.t * fall) % h;
    const drift = fixed(n + 2) * VIEW - r.dist * (near ? 0.5 : 0.1) + Math.sin(r.t * 1.4 + i) * 8;
    const x = LEFT + (((drift % VIEW) + VIEW) % VIEW);
    ctx.beginPath();
    ctx.arc(x, y, (near ? 1.8 : 1) + fixed(n + 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A garland of bulbs hung across the top of the screen. */
function drawGarland(ctx: CanvasRenderingContext2D, r: Run, k: number) {
  const span = 90;
  const off = (r.dist * 0.2) % span;
  ctx.strokeStyle = "#2f6b4f";
  ctx.lineWidth = 2;
  let i = Math.floor((r.dist * 0.2) / span) * 5;
  for (let x = LEFT - off; x < W; x += span) {
    ctx.beginPath();
    ctx.moveTo(x, 2);
    ctx.quadraticCurveTo(x + span / 2, 26, x + span, 2);
    ctx.stroke();
    for (let b = 1; b <= 5; b++, i++) {
      const t = b / 6;
      const lit = Math.sin(r.t * 4 + i * 1.7) > -0.3;
      ctx.fillStyle = bulb(i);
      ctx.globalAlpha = lit ? 1 : 0.35;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = lit ? 9 * k : 0;
      ctx.beginPath();
      ctx.ellipse(x + span * t, 2 + 48 * t * (1 - t) + 5, 2.6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

/** A reindeer in the very box the goose had: body, head, antlers, a red nose, legs at full gallop. */
function drawReindeer(ctx: CanvasRenderingContext2D, x: number, top: number, w: number, h: number, t: number, k: number) {
  const gallop = Math.sin(t * 16) * 4;
  ctx.strokeStyle = "#c98a52";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const [dx, sway] of [[10, -gallop], [15, gallop], [24, -gallop], [29, gallop]] as const) {
    ctx.moveTo(x + dx, top + h * 0.6);
    ctx.lineTo(x + dx + sway, top + h + 1);
  }
  ctx.stroke();
  ctx.fillStyle = "#c98a52";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.6, top + h * 0.55, w * 0.34, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // It flies left, towards him: the head is in front.
  ctx.beginPath();
  ctx.ellipse(x + 8, top + h * 0.28, 7, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffe9c4";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 10, top + 2);
  ctx.lineTo(x + 14, top - 8);
  ctx.moveTo(x + 13, top - 4);
  ctx.lineTo(x + 20, top - 7);
  ctx.moveTo(x + 11, top + 2);
  ctx.lineTo(x + 6, top - 7);
  ctx.stroke();
  ctx.fillStyle = "#05050a";
  ctx.fillRect(x + 6, top + h * 0.18, 2, 2);
  ctx.fillStyle = "#ff4d5e";
  ctx.shadowColor = "#ff4d5e";
  ctx.shadowBlur = 10 * k;
  ctx.beginPath();
  ctx.arc(x + 1.5, top + h * 0.36, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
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
  drawSnow(ctx, r, ground, false);
  // The snowy field under the road.
  const field = ctx.createLinearGradient(0, ground, 0, H);
  field.addColorStop(0, night ? "#4a5a86" : "#6f5f9a");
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
  ctx.strokeStyle = "#e8f2ff";
  ctx.lineWidth = 3;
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
      ctx.shadowBlur = 0;
      drawReindeer(ctx, o.x, top, o.w, o.h, r.t, k);
    } else if (o.kind === "log") {
      // A yule log under its snow, wound with lights.
      ctx.beginPath();
      ctx.roundRect(o.x, top, o.w, o.h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffd9a8";
      ctx.beginPath();
      ctx.ellipse(o.x + 6, top + o.h / 2, 4, o.h / 2 - 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(o.x + 2, top - 1, o.w - 4, 5, 3);
      ctx.fill();
      for (let i = 0, x = o.x + 14; x < o.x + o.w - 3; i++, x += 9) {
        ctx.fillStyle = bulb(i + Math.floor(r.t * 3));
        ctx.fillRect(x, top + o.h / 2 + (i % 2 ? 2 : -3), 3.5, 3.5);
      }
    } else {
      // A little Christmas tree, star on top.
      ctx.beginPath();
      ctx.moveTo(o.x, ground);
      ctx.lineTo(o.x + o.w / 2, top);
      ctx.lineTo(o.x + o.w, ground);
      ctx.fill();
      ctx.shadowBlur = 0;
      for (let i = 0; i < 6; i++) {
        const t = 0.3 + i * 0.11;
        ctx.fillStyle = bulb(i + Math.floor(r.t * 3));
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2 + (i % 2 ? 1 : -1) * o.w * t * 0.3, top + o.h * t, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffcc29";
      ctx.shadowColor = "#ffcc29";
      ctx.shadowBlur = 10 * k;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 ? 2.4 : 6;
        ctx.lineTo(o.x + o.w / 2 + Math.cos(a) * rad, top + Math.sin(a) * rad);
      }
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
  // A scarf streaming behind him, and his Santa hat.
  const wave = Math.sin(r.t * 14) * 3;
  ctx.strokeStyle = "#39ffb0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(X + 11, headY + 7);
  ctx.quadraticCurveTo(X - 2, headY + 4 + wave, X - 16, headY + 9 - wave);
  ctx.stroke();
  ctx.fillStyle = "#e0243a";
  ctx.beginPath();
  ctx.moveTo(X + 8, headY - 4);
  ctx.quadraticCurveTo(X + 11, headY - 18, X + 1, headY - 12 + wave * 0.5);
  ctx.quadraticCurveTo(X + 11, headY - 9, X + 20, headY - 4);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(X + 7, headY - 6, 15, 4, 2);
  ctx.arc(X + 1, headY - 12 + wave * 0.5, 3, 0, Math.PI * 2);
  ctx.fill();
  drawSnow(ctx, r, H, true);
  drawGarland(ctx, r, k);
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
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!started && !hud.over && <p className="pointer-events-none absolute inset-x-0 top-1/3 animate-pulse text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Touche l&apos;écran ou ↑ pour courir</p>}
        {hud.over && (
          <Curtain title="Au four !" lines={[`${hud.m} mètres`, ENDINGS[hud.m % ENDINGS.length]!]} onAgain={again}>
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
