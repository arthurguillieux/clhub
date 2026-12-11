"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CAR, H, ROAD, SIZES, W, carX, metres, newDrive, sceneryAt, steer, step, type Drive, type Thing } from "@/modules/arcade/domain/byd";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const DENSITY = 2;
const COLOR = "#3fd1c4";
const BULBS = ["#ff4d5e", "#ffcc29", "#39ffb0", "#29e0ff", "#ff3ec9"] as const;
/** A number from 0 to 1 that never changes for a given tree or house. */
const fixed = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

type Ctx = CanvasRenderingContext2D;
const disc = (ctx: Ctx, x: number, y: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};
const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

/** The two verges, scrolling with the road: houses in town, fields and trees, then snow and firs. */
function verges(ctx: Ctx, d: Drive) {
  const { place, night } = sceneryAt(metres(d));
  const ground = [night ? "#12122c" : "#25254a", night ? "#0b2418" : "#1d4a2c", night ? "#46557c" : "#8798c4"][place]!;
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);
  const gap = 78;
  for (let n = Math.floor((d.dist - H - gap) / gap); n * gap < d.dist + gap * 2; n++) {
    const y = d.dist - n * gap;
    for (const side of [0, 1]) {
      const seed = n * 2 + side;
      const x = side === 0 ? 10 + fixed(seed) * 18 : W - 10 - fixed(seed) * 18;
      if (place === 0) {
        const h = 40 + fixed(seed + 3) * 24;
        box(ctx, x - 18, y - h / 2, 36, h, 4, fixed(seed + 5) > 0.5 ? "#3a2a66" : "#2b3a66");
        for (let i = 0; i < 4; i++) box(ctx, x - 12 + (i % 2) * 15, y - h / 2 + 7 + Math.floor(i / 2) * 15, 8, 8, 1, fixed(seed + i + 9) > 0.4 ? "#ffd27a" : "#4a4a78");
      } else if (place === 1) {
        disc(ctx, x, y, 15 + fixed(seed + 1) * 7, night ? "#14402a" : "#2f7a45");
        disc(ctx, x - 4, y - 4, 7, night ? "#1d5436" : "#46a35c");
      } else {
        ctx.fillStyle = night ? "#123a30" : "#1f6a50";
        ctx.beginPath();
        ctx.moveTo(x, y - 24);
        ctx.lineTo(x + 15, y + 14);
        ctx.lineTo(x - 15, y + 14);
        ctx.fill();
        disc(ctx, x, y - 22, 4, "#fff");
      }
    }
  }
  // A string of Christmas bulbs runs along each side of the road.
  const step_ = 34;
  for (let n = Math.floor((d.dist - H) / step_) - 1; n * step_ < d.dist + step_; n++) {
    const y = d.dist - n * step_;
    const on = Math.sin(d.t * 5 + n) > -0.4;
    ctx.globalAlpha = on ? 1 : 0.4;
    disc(ctx, ROAD.left - 7, y, 3, BULBS[((n % 5) + 5) % 5]!);
    disc(ctx, ROAD.right + 7, y, 3, BULBS[(((n + 2) % 5) + 5) % 5]!);
    ctx.globalAlpha = 1;
  }
  // The road itself.
  ctx.fillStyle = night ? "#0c0c18" : "#1b1b2c";
  ctx.fillRect(ROAD.left, 0, ROAD.right - ROAD.left, H);
  ctx.fillStyle = "#e8e8f4";
  ctx.fillRect(ROAD.left, 0, 3, H);
  ctx.fillRect(ROAD.right - 3, 0, 3, H);
  ctx.fillStyle = "#8a8aa8";
  for (let y = (d.dist % 56) - 56; y < H; y += 56) {
    ctx.fillRect(138 - 2, y, 4, 28);
    ctx.fillRect(222 - 2, y, 4, 28);
  }
}

function drawThing(ctx: Ctx, t: Thing, time: number) {
  const { w, h } = SIZES[t.kind];
  const { x, y } = t;
  if (t.kind === "cone") {
    box(ctx, x - w / 2, y + h / 2 - 6, w, 6, 2, "#ff7a29");
    ctx.fillStyle = "#ff7a29";
    ctx.beginPath();
    ctx.moveTo(x, y - h / 2);
    ctx.lineTo(x + 10, y + h / 2 - 5);
    ctx.lineTo(x - 10, y + h / 2 - 5);
    ctx.fill();
    box(ctx, x - 6, y - 1, 12, 5, 1, "#fff");
  } else if (t.kind === "log") {
    box(ctx, x - w / 2, y - h / 2, w, h, 12, "#8a5a32");
    disc(ctx, x - w / 2 + 11, y, 10, "#d9a86c");
    disc(ctx, x - w / 2 + 11, y, 5, "#b07c46");
    box(ctx, x - w / 2 + 18, y - h / 2 - 2, w - 24, 7, 3, "#fff");
  } else if (t.kind === "fir") {
    // Fallen across the lane, its lights still on.
    box(ctx, x + w / 2 - 14, y - 5, 14, 10, 2, "#8a5a32");
    ctx.fillStyle = "#2f9a62";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2 - 12, y - h / 2);
    ctx.lineTo(x + w / 2 - 12, y + h / 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) disc(ctx, x - w / 2 + 16 + i * 9, y + (i % 2 ? 1 : -1) * i * 2.4, 3, BULBS[(i + Math.floor(time * 3)) % 5]!);
  } else if (t.kind === "tractor") {
    for (const dx of [-w / 2, w / 2 - 12]) {
      box(ctx, x + dx, y + 2, 12, 34, 4, "#0b0b12");
      box(ctx, x + dx + 2, y - h / 2 + 4, 8, 18, 3, "#0b0b12");
    }
    box(ctx, x - 16, y - h / 2, 32, h - 8, 7, "#d63a4a");
    box(ctx, x - 12, y + 2, 24, 22, 4, "#ffd9a0");
    disc(ctx, x, y + 12, 7, "#6a8fd0");
    disc(ctx, x - 7, y - h / 2 + 5, 3, "#ffe9a0");
    disc(ctx, x + 7, y - h / 2 + 5, 3, "#ffe9a0");
  } else if (t.kind === "goose") {
    const dir = t.vx >= 0 ? 1 : -1;
    const flap = Math.sin(time * 14) * 5;
    ctx.fillStyle = "#e8e8f4";
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x - dir * 3, y - 8 - flap / 2, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    disc(ctx, x + dir * 17, y - 3, 6, "#fff");
    box(ctx, x + dir * 20 - (dir < 0 ? 8 : 0), y - 4, 8, 4, 1, "#ff7a29");
  } else if (t.kind === "ice") {
    ctx.fillStyle = "rgba(150,220,255,0.55)";
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 6);
    ctx.lineTo(x - 2, y - 12);
    ctx.moveTo(x + 2, y + 10);
    ctx.lineTo(x + 18, y + 3);
    ctx.stroke();
  } else if (t.kind === "bolt") {
    ctx.shadowColor = "#ffd84a";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#ffd84a";
    ctx.beginPath();
    for (const [px, py] of [[4, -17], [-12, 3], [-1, 3], [-5, 17], [12, -5], [1, -5]] as const) ctx.lineTo(x + px, y + py);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    ctx.shadowColor = "#ff3ec9";
    ctx.shadowBlur = 24;
    disc(ctx, x, y, 15, "#ff3ec9");
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("S", x, y + 7);
  }
}

/** The little electric car from above, the turkey's head poking out of the sunroof. */
function drawCar(ctx: Ctx, d: Drive) {
  const x = carX(d.pos);
  const y = CAR.y;
  const lean = (d.lane - d.pos) * 0.16;
  ctx.save();
  ctx.translate(x, y + CAR.h / 2);
  ctx.rotate(lean);
  ctx.translate(0, -CAR.h / 2);
  if (d.sport > 0) {
    for (let i = 0; i < 3; i++) box(ctx, -14 + i * 11, CAR.h + 2, 5, 18 + Math.sin(d.t * 30 + i) * 9, 3, "#ff3ec9");
  }
  for (const [wx, wy] of [[-22, 8], [15, 8], [-22, 44], [15, 44]] as const) box(ctx, wx, wy, 7, 16, 3, "#05050a");
  ctx.shadowColor = d.sport > 0 ? "#ff3ec9" : COLOR;
  ctx.shadowBlur = 20;
  box(ctx, -19, 0, 38, CAR.h, 13, d.slow > 0 && Math.floor(d.t * 12) % 2 ? "#ff8f6a" : COLOR);
  ctx.shadowBlur = 0;
  box(ctx, -14, 13, 28, 14, 5, "#d6f4ff");
  box(ctx, -13, 49, 26, 9, 4, "#d6f4ff");
  disc(ctx, -11, 3, 3, "#fff6c0");
  disc(ctx, 11, 3, 3, "#fff6c0");
  // The turkey: tail fanned behind, head out, Santa hat.
  for (let i = -2; i <= 2; i++) disc(ctx, i * 6, 45 - Math.abs(i), 4.5, i % 2 ? "#c0602a" : "#8a4b22");
  disc(ctx, 0, 34, 10, "#a85c28");
  disc(ctx, -3.5, 31, 2.6, "#fff");
  disc(ctx, 3.5, 31, 2.6, "#fff");
  disc(ctx, -3.5, 30.5, 1.2, "#000");
  disc(ctx, 3.5, 30.5, 1.2, "#000");
  ctx.fillStyle = "#f2b631";
  ctx.beginPath();
  ctx.moveTo(-3, 28);
  ctx.lineTo(3, 28);
  ctx.lineTo(0, 22);
  ctx.fill();
  ctx.fillStyle = "#e0243a";
  ctx.beginPath();
  ctx.moveTo(-9, 38);
  ctx.quadraticCurveTo(0, 56, 7, 38);
  ctx.fill();
  disc(ctx, 1, 49, 3, "#fff");
  ctx.restore();
}

/** The caterer's van, nosing in at the bottom of the screen while he is on the turkey's tail. */
function drawVan(ctx: Ctx, d: Drive) {
  const near = d.end === "caught" ? 1 : Math.min(1, d.chase / 1.2) || Math.max(0, 1 - d.t / 2.5);
  if (near <= 0) return;
  const x = carX(d.pos) + Math.sin(d.t * 3) * 4;
  const y = H + 10 - near * (d.end === "caught" ? 70 : 52);
  box(ctx, x - 25, y, 50, 90, 10, "#e8e8f4");
  box(ctx, x - 20, y + 9, 40, 16, 5, "#8fb8d0");
  ctx.fillStyle = "#d63a4a";
  ctx.font = "700 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TRAITEUR", x, y + 41);
  const lit = Math.floor(d.t * 8) % 2;
  disc(ctx, x - 16, y + 2, 4, lit ? "#ff4d5e" : "#ffcc29");
  disc(ctx, x + 16, y + 2, 4, lit ? "#ffcc29" : "#ff4d5e");
}

function draw(ctx: Ctx, d: Drive) {
  ctx.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
  ctx.shadowBlur = 0;
  verges(ctx, d);
  for (const t of d.things) drawThing(ctx, t, d.t);
  drawCar(ctx, d);
  drawVan(ctx, d);
  // Falling snow.
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < 45; i++) {
    const y = (fixed(i + 1) * H + d.t * (60 + fixed(i) * 50) + d.dist * 0.2) % H;
    disc(ctx, fixed(i + 50) * W + Math.sin(d.t + i) * 6, y, 1 + fixed(i + 90), "#fff");
  }
  ctx.globalAlpha = 1;
  // The battery, on the right verge.
  const low = d.battery < 25;
  box(ctx, W - 22, 14, 14, 124, 5, "#05050a");
  box(ctx, W - 18, 10, 6, 5, 1, "#05050a");
  const fill = (116 * d.battery) / 100;
  box(ctx, W - 19, 18 + (116 - fill), 8, fill, 2, low ? (Math.floor(d.t * 6) % 2 ? "#ff4d5e" : "#ffcc29") : "#39ffb0");
  if (low && !d.end) {
    ctx.fillStyle = "#ffcc29";
    ctx.font = "700 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("BATTERIE !", W / 2, 34);
  }
}

const hudOf = (d: Drive) => ({ m: metres(d), end: d.end, battery: Math.ceil(d.battery / 5) * 5 });

export function BeatYourDindon({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drive = useRef<Drive>(newDrive());
  const startedRef = useRef(false);
  const shown = useRef(hudOf(newDrive()));
  const swipe = useRef<number | null>(null);
  const [hud, setHud] = useState(() => hudOf(newDrive()));
  const [started, setStarted] = useState(false);
  const { result, submit, reset } = useScore("beat-your-dindon");
  const over = hud.end !== null;
  useGameLock(started && !over);
  const { paused, pausedRef, toggle, resume } = usePause(started && !over);

  const turn = useCallback(
    (by: -1 | 1) => {
      if (pausedRef.current || drive.current.end) return;
      if (!startedRef.current) {
        startedRef.current = true;
        setStarted(true);
      }
      drive.current = steer(drive.current, by);
    },
    [pausedRef],
  );

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (startedRef.current && !pausedRef.current) {
        const r = step(drive.current, dt, Math.random);
        drive.current = r.drive;
        if (r.events.includes("bump")) navigator.vibrate?.(80);
      }
      const d = drive.current;
      const next = hudOf(d);
      const prev = shown.current;
      if (next.m !== prev.m || next.end !== prev.end || next.battery !== prev.battery) {
        if (next.end && !prev.end && next.m > 0) void submit(next.m, { seconds: Math.round(d.t) });
        shown.current = next;
        setHud(next);
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, d);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === "ArrowLeft" || e.key === "q" || e.key === "a" ? -1 : e.key === "ArrowRight" || e.key === "d" ? 1 : null;
      if (by === null) return;
      e.preventDefault();
      if (!e.repeat) turn(by);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [submit, pausedRef, turn]);

  function again() {
    drive.current = newDrive();
    startedRef.current = false;
    setStarted(false);
    shown.current = hudOf(drive.current);
    setHud(shown.current);
    resume();
    reset();
  }

  const key = "grid h-16 min-w-24 select-none place-items-center rounded-lg border-2 border-[#2d2d52] bg-[#12122a] text-3xl text-[#e8e8f4] active:bg-[#2d2d52] [touch-action:none]";
  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest" style={{ color: COLOR }}>
        <span className="whitespace-nowrap">
          <span className="tabular-nums text-[#e8e8f4]">{hud.m}</span> m
        </span>
        <span className="sr-only">Batterie {hud.battery} %</span>
        <span className="text-xl">
          <HiLine best={best} score={hud.m} unit="m" />
        </span>
      </div>
      <div
        className="relative"
        style={{ touchAction: "none" }}
        // A slide changes lane the way the finger went; a simple touch goes to the side touched.
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          if (swipe.current === null) return;
          const moved = e.clientX - swipe.current;
          swipe.current = null;
          const r = e.currentTarget.getBoundingClientRect();
          turn(Math.abs(moved) > 24 ? (moved > 0 ? 1 : -1) : e.clientX - r.left > r.width / 2 ? 1 : -1);
        }}
      >
        <canvas ref={canvas} width={W * DENSITY} height={H * DENSITY} className="block w-full" aria-label="La route du dindon" />
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!started && !over && <p className="pointer-events-none absolute inset-x-6 top-1/3 animate-pulse rounded-lg bg-black/70 p-3 text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Glisse à gauche ou à droite pour démarrer</p>}
        {over && (
          <Curtain title={hud.end === "caught" ? "Rattrapé !" : "Panne sèche !"} lines={[`${hud.m} mètres`, hud.end === "caught" ? "Le traiteur te remercie." : "Plus un électron. Le four n’est pas loin."]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow
        left={<PauseButton show={started && !over} paused={paused} onToggle={toggle} />}
        right={
          <button type="button" className={key} onPointerDown={() => turn(1)} aria-label="Voie de droite">
            ▶
          </button>
        }
      >
        <button type="button" className={key} onPointerDown={() => turn(-1)} aria-label="Voie de gauche">
          ◀
        </button>
      </PadRow>
    </div>
  );
}
