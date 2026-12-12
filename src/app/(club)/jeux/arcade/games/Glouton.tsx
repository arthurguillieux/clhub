"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COLS, PLAYER_MS, ROWS, START, advance, dropTable, guestMs, newGame, respawn, want, type Dir, type GloutonState } from "@/modules/arcade/domain/glouton";
import { Banner, Curtain, HiLine, PadChoice, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const T = 26;
const GUEST_COLORS = { chaser: "#4a9d6a", ambusher: "#d98a3d", wanderer: "#8a63c4" } as const;

/** Where things are drawn, in tiles: between two tiles while they move, so the motion is smooth. */
interface Anim {
  player: { x: number; y: number };
  guests: { x: number; y: number }[];
}

/** The walls, glow included, drawn once per maze into a layer of their own: a blur on every wall tile at every
 * frame is what made the game stutter. */
const wallLayer: { walls: boolean[][] | null; canvas: HTMLCanvasElement | null } = { walls: null, canvas: null };
function wallsLayer(walls: boolean[][]): HTMLCanvasElement | null {
  if (wallLayer.canvas && wallLayer.walls === walls) return wallLayer.canvas;
  const c = wallLayer.canvas ?? document.createElement("canvas");
  c.width = COLS * T;
  c.height = ROWS * T;
  const g = c.getContext("2d");
  if (!g) return null;
  g.clearRect(0, 0, c.width, c.height);
  // Each wall square is a red velvet seat: back, armrests, a lighter cushion.
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (walls[y]![x]) {
        g.fillStyle = "#5e121d";
        g.beginPath();
        g.roundRect(x * T + 1, y * T + 1, T - 2, T - 2, 5);
        g.fill();
        g.fillStyle = "#9c2234";
        g.beginPath();
        g.roundRect(x * T + 4, y * T + 2, T - 8, T * 0.55, 6);
        g.fill();
        g.fillStyle = "#c0394a";
        g.fillRect(x * T + 5, y * T + T * 0.66, T - 10, 4);
      }
  wallLayer.walls = walls;
  wallLayer.canvas = c;
  return c;
}

function draw(ctx: CanvasRenderingContext2D, s: GloutonState, now: number, anim: Anim) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#140e1c";
  ctx.fillRect(0, 0, COLS * T, ROWS * T);
  const layer = wallsLayer(s.walls);
  if (layer) ctx.drawImage(layer, 0, 0);
  const puff = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // spilt popcorn (never two squares alike) and ice-cream bars
  for (const k of s.crumbs) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    const h = (x * 31 + y * 17) % 5;
    const cx = x * T + T / 2 + (h % 3) - 1;
    const cy = y * T + T / 2 + (h % 2);
    puff(cx - 1.5, cy, 2.2, "#fff1b8");
    puff(cx + 1.8, cy + 0.8, 1.9, "#ffd966");
    puff(cx + 0.2, cy - 1.8, 1.8, "#fff8df");
  }
  const pulse = 0.88 + 0.12 * Math.sin(now / 160);
  for (const k of s.pies) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    const cx = x * T + T / 2;
    const cy = y * T + T / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.5);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = "#ffb3d1";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#e8c488";
    ctx.fillRect(-1.8, 3, 3.6, 8);
    ctx.fillStyle = "#6b3a24";
    ctx.beginPath();
    ctx.roundRect(-5, -10, 10, 15, [5, 5, 2, 2]);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#a8654a";
    ctx.fillRect(-2.5, -7, 2, 9);
    ctx.restore();
  }
  // the golden bucket, while it lasts
  if (s.bonus > 0 && (s.bonus > 2000 || Math.floor(now / 140) % 2)) {
    const cx = START.x * T + T / 2;
    const cy = START.y * T + T / 2 + Math.sin(now / 200) * 1.5;
    ctx.shadowColor = "#ffcc29";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ffcc29";
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 3);
    ctx.lineTo(cx + 9, cy - 3);
    ctx.lineTo(cx + 6, cy + 10);
    ctx.lineTo(cx - 6, cy + 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    for (const [dx, dy, r] of [[-5, -5, 4], [1, -7, 4.5], [6, -4, 3.5]] as const) puff(cx + dx, cy + dy, r, "#fff4cc");
    // a pulsing golden ring and sparkles, so it can't be taken for spilt popcorn coming back
    ctx.strokeStyle = "#ffcc29";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 13 + 3 * Math.sin(now / 150), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 4; i++) {
      const a = now / 500 + (i * Math.PI) / 2;
      ctx.fillRect(cx + Math.cos(a) * 15 - 1, cy + 2 + Math.sin(a) * 15 - 1, 2.4, 2.4);
    }
  }
  // the torch: a pool of light nobody dares to cross
  for (const t of s.tables) {
    const dim = t.ttl < 1200 && Math.floor(now / 120) % 2;
    const cx = t.x * T + T / 2;
    const cy = t.y * T + T / 2;
    const light = ctx.createRadialGradient(cx, cy, 1, cx, cy, T * 0.75);
    light.addColorStop(0, dim ? "rgba(255,240,150,0.4)" : "rgba(255,246,180,0.98)");
    light.addColorStop(1, "rgba(255,246,180,0)");
    ctx.fillStyle = light;
    ctx.fillRect(cx - T, cy - T, T * 2, T * 2);
    ctx.fillStyle = "#8a8aa8";
    ctx.fillRect(cx - 3, cy - 1, 6, 9);
    ctx.fillRect(cx - 5, cy - 5, 10, 5);
  }
  // spectators on their phones, the screen lighting their chin. Dazzled: pale, dizzy, standing still.
  for (const [gi, g] of s.guests.entries()) {
    if (g.away > 0) continue;
    const gp = anim.guests[gi] ?? g;
    const stunned = g.stun > 0;
    const blink = stunned && g.stun < 1500 && Math.floor(now / 140) % 2;
    const shirt = stunned ? (blink ? "#e8e8f4" : "#3a5cff") : GUEST_COLORS[g.kind];
    const cx = gp.x * T + T / 2;
    const cy = gp.y * T + T / 2;
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(cx - T * 0.29, cy - 1, T * 0.58, T * 0.44, 4);
    ctx.fill();
    ctx.fillStyle = stunned ? "#cfe0ff" : "#f0c39a";
    ctx.beginPath();
    ctx.arc(cx, cy - T * 0.18, T * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#05050a";
    if (stunned) {
      ctx.fillRect(cx - 5, cy - T * 0.22, 3, 1.5);
      ctx.fillRect(cx + 2, cy - T * 0.22, 3, 1.5);
    } else {
      ctx.fillRect(cx - 4, cy - T * 0.24, 2, 3);
      ctx.fillRect(cx + 2, cy - T * 0.24, 2, 3);
      ctx.shadowColor = "#bfe6ff";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#cdefff";
      ctx.fillRect(cx + 1, cy + 1, 7, 10);
      ctx.shadowBlur = 0;
    }
  }
  // the usher: red jacket, pill-box cap, running after every kernel
  const p = s.player;
  const cx = anim.player.x * T + T / 2;
  const cy = anim.player.y * T + T / 2 + 2;
  const r = T * 0.36;
  const look = { right: [2, 0], left: [-2, 0], up: [0, -2], down: [0, 2] }[p.dir] as [number, number];
  ctx.shadowColor = "#ffcc29";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#d63a4a";
  ctx.beginPath();
  ctx.roundRect(cx - r, cy, r * 2, r * 1.05, 5);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd9b3";
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.25, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d63a4a";
  ctx.beginPath();
  ctx.roundRect(cx - r * 0.7, cy - r * 1.45, r * 1.4, r * 0.65, 3);
  ctx.fill();
  ctx.fillStyle = "#ffcc29";
  ctx.fillRect(cx - r * 0.7, cy - r * 0.95, r * 1.4, 2);
  ctx.fillRect(cx - 1, cy + r * 0.6, 2, 2);
  ctx.fillStyle = "#05050a";
  ctx.fillRect(cx - 4 + look[0], cy - 4 + look[1], 2.5, 3.5);
  ctx.fillRect(cx + 2 + look[0], cy - 4 + look[1], 2.5, 3.5);
  const chew = 1 + 1.6 * Math.abs(Math.sin(now / 95));
  ctx.beginPath();
  ctx.ellipse(cx + look[0] * 0.5, cy + 2 + look[1] * 0.5, 3, chew, 0, 0, Math.PI * 2);
  ctx.fill();
  if (s.pop) {
    ctx.fillStyle = "#ffe27a";
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`+${s.pop.points}`, s.pop.x * T + T / 2, s.pop.y * T - (900 - s.pop.ttl) / 60);
  }
}

export function Glouton({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<GloutonState>(newGame());
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, tables: 3, over: false });
  const shown = useRef(hud);
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);
  const { result, submit, reset } = useScore("glouton");
  // Smoothness: the logic moves by whole tiles; the screen glides between them.
  const glide = useRef<{ level: number; guests: { px: number; py: number; x: number; y: number; at: number }[] }>({ level: 0, guests: [] });
  useGameLock(started && !hud.over);
  const { paused, pausedRef, seconds, toggle, resume } = usePause(started && !hud.over);

  const dir = useCallback((d: Dir) => {
    if (pausedRef.current) return;
    startedRef.current = true;
    setStarted(true);
    state.current = want(state.current, d);
  }, [pausedRef]);
  const table = useCallback(() => {
    if (pausedRef.current) return;
    state.current = dropTable(state.current);
  }, [pausedRef]);

  useEffect(() => {
    const map: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", z: "up", q: "left" };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "t" || e.key === "T" || e.key === "Enter") {
        e.preventDefault();
        table();
        return;
      }
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      dir(d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dir, table]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let deadAt = 0;
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      let s = state.current;
      if (startedRef.current && !pausedRef.current) {
        if (s.status === "dead") {
          deadAt ||= now;
          if (now - deadAt > 900) {
            s = respawn(s);
            deadAt = 0;
          }
        } else s = advance(s, dt, Math.random);
        state.current = s;
      }
      const next = { score: s.score, lives: s.lives, level: s.level, tables: s.tablesLeft, over: s.status === "over" };
      const c = shown.current;
      if (next.score !== c.score || next.lives !== c.lives || next.level !== c.level || next.tables !== c.tables || next.over !== c.over) {
        if (next.over && !c.over && next.score > 0) void submit(next.score, { level: next.level, seconds: seconds() });
        shown.current = next;
        setHud(next);
      }
      // The usher glides from the tile he left; the guests do the same.
      const pk = Math.min(1, s.playerAcc / PLAYER_MS);
      const gms = guestMs(s.level);
      const g = glide.current;
      if (g.level !== s.level || g.guests.length !== s.guests.length) g.guests = s.guests.map((u) => ({ px: u.x, py: u.y, x: u.x, y: u.y, at: 0 }));
      g.level = s.level;
      const guests = s.guests.map((u, i) => {
        const a = g.guests[i]!;
        if (u.x !== a.x || u.y !== a.y) {
          const jump = Math.abs(u.x - a.x) + Math.abs(u.y - a.y) > 1;
          a.px = jump ? u.x : a.x;
          a.py = jump ? u.y : a.y;
          a.x = u.x;
          a.y = u.y;
          a.at = now;
        }
        const gk = Math.min(1, (now - a.at) / gms);
        return { x: a.px + (a.x - a.px) * gk, y: a.py + (a.y - a.py) * gk };
      });
      const anim = { player: { x: s.player.px + (s.player.x - s.player.px) * pk, y: s.player.py + (s.player.y - s.player.py) * pk }, guests };
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, s, now, anim);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [submit, pausedRef, seconds]);

  const touch = useRef<{ x: number; y: number } | null>(null);

  function again() {
    resume();
    state.current = newGame();
    startedRef.current = false;
    setStarted(false);
    shown.current = { score: 0, lives: 3, level: 1, tables: 3, over: false };
    setHud(shown.current);
    reset();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#ff6b6b]">
        <span className="whitespace-nowrap">
          Score <span className="tabular-nums text-[#e8e8f4]">{hud.score}</span>
        </span>
        <span aria-label={`${hud.lives} vies`}>{"●".repeat(Math.max(0, hud.lives))}</span>
        <span>
          Niv. <span className="text-[#e8e8f4]">{hud.level}</span>
        </span>
      </div>
      <p className="bg-black px-4 text-center text-xl">
        <HiLine best={best} score={hud.score} />
      </p>
      <div
        className="relative"
        style={{ touchAction: "none" }}
        onTouchStart={(e) => {
          const t = e.touches[0]!;
          touch.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          if (!touch.current) return;
          const t = e.touches[0]!;
          const dx = t.clientX - touch.current.x;
          const dy = t.clientY - touch.current.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
          dir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
          touch.current = { x: t.clientX, y: t.clientY };
        }}
      >
        <canvas ref={canvas} width={COLS * T} height={ROWS * T} className="block w-full" aria-label="La salle de cinéma" />
        {!started && !hud.over && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4 text-center">
            <p className="animate-pulse text-3xl uppercase tracking-widest text-[#e8e8f4]">Appuie sur une flèche</p>
          </div>
        )}
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {hud.over && (
          <Curtain title="Fin de séance" lines={[`${hud.score} points`, `niveau ${hud.level}`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow cross
        left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />}
        right={
          <button type="button" onClick={table} disabled={hud.tables <= 0} aria-label="Allumer la lampe torche" className="grid h-16 min-w-16 place-items-center rounded-lg border-2 border-[#ffe9a0] bg-black px-1 text-base uppercase leading-tight text-[#ffe9a0] disabled:opacity-40">
            Torche
            <span className="text-2xl">{hud.tables}</span>
          </button>
        }
      >
        <PadChoice onDir={dir} />
      </PadRow>
    </div>
  );
}
