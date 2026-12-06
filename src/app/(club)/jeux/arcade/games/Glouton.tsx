"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLAYER_MS, SIZE, advance, dropTable, guestMs, newGame, respawn, stepAhead, want, type Dir, type GloutonState } from "@/modules/arcade/domain/glouton";
import { Banner, Curtain, DPad, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const T = 22;
const GUEST_COLORS = { chaser: "#ff4d5e", ambusher: "#ff7a29", wanderer: "#c04dff" } as const;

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
  c.width = SIZE * T;
  c.height = SIZE * T;
  const g = c.getContext("2d");
  if (!g) return null;
  g.clearRect(0, 0, c.width, c.height);
  g.shadowColor = "#29e0ff";
  g.shadowBlur = 6;
  g.fillStyle = "#14325a";
  g.strokeStyle = "#29e0ff";
  g.lineWidth = 1;
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++)
      if (walls[y]![x]) {
        g.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
        g.strokeRect(x * T + 1.5, y * T + 1.5, T - 3, T - 3);
      }
  wallLayer.walls = walls;
  wallLayer.canvas = c;
  return c;
}

function draw(ctx: CanvasRenderingContext2D, s: GloutonState, now: number, anim: Anim) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, SIZE * T, SIZE * T);
  const layer = wallsLayer(s.walls);
  if (layer) ctx.drawImage(layer, 0, 0);
  // crumbs (a few beige specks, never two tiles alike) and pies
  ctx.fillStyle = "#e8cf9a";
  for (const k of s.crumbs) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    const h = (x * 31 + y * 17) % 5;
    const cx = x * T + T / 2;
    const cy = y * T + T / 2;
    ctx.fillRect(cx - 3 + (h % 3) - 1, cy - 2 + (h % 2), 3, 2);
    ctx.fillRect(cx + 1, cy + 1 - (h % 2), 2, 2);
  }
  const pulse = 0.85 + 0.15 * Math.sin(now / 160);
  for (const k of s.pies) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    const cx = x * T + T / 2;
    const cy = y * T + T / 2;
    const r = T * 0.38 * pulse;
    ctx.shadowColor = "#ff3ec9";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#d98a3d";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ff9ad5";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d98a3d";
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + 0.3;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * r * 0.72, cy - Math.sin(a) * r * 0.72);
      ctx.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
      ctx.stroke();
    }
  }
  // tables
  for (const t of s.tables) {
    ctx.fillStyle = t.ttl < 1200 && Math.floor(now / 120) % 2 ? "#5a3a1a" : "#b9722e";
    ctx.fillRect(t.x * T + 2, t.y * T + 2, T - 4, T - 4);
    ctx.fillStyle = "#e8c488";
    ctx.fillRect(t.x * T + 4, t.y * T + 4, T - 8, 3);
  }
  // hungry guests: a head, a shirt, a fork held up (and a drop of drool). Stunned: pale, dizzy, standing still.
  for (const [gi, g] of s.guests.entries()) {
    if (g.away > 0) continue;
    const gp = anim.guests[gi] ?? g;
    const stunned = g.stun > 0;
    const blink = stunned && g.stun < 1500 && Math.floor(now / 140) % 2;
    const shirt = stunned ? (blink ? "#e8e8f4" : "#3a5cff") : GUEST_COLORS[g.kind];
    const cx = gp.x * T + T / 2;
    const cy = gp.y * T + T / 2;
    ctx.shadowColor = shirt;
    ctx.shadowBlur = 10;
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(cx - T * 0.27, cy - 1, T * 0.54, T * 0.42, 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = stunned ? "#cfe0ff" : "#ffd9b3";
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
      ctx.fillStyle = "#29e0ff";
      ctx.fillRect(cx + 1, cy - T * 0.1, 2, 3);
    }
    // the fork
    ctx.strokeStyle = "#e8e8f4";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + T * 0.3, cy + T * 0.2);
    ctx.lineTo(cx + T * 0.38, cy - T * 0.32);
    ctx.moveTo(cx + T * 0.33, cy - T * 0.32);
    ctx.lineTo(cx + T * 0.43, cy - T * 0.32);
    ctx.stroke();
  }
  // the glutton: round and plump, a chef's toque, a wide mouth that chews as he runs
  const p = s.player;
  const cx = anim.player.x * T + T / 2;
  const cy = anim.player.y * T + T / 2 + 2;
  const r = T * 0.36;
  const look = { right: [2, 0], left: [-2, 0], up: [0, -2], down: [0, 2] }[p.dir] as [number, number];
  ctx.shadowColor = "#ff9f43";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#ffb347";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(cx - r * 0.7, cy - r * 1.45, r * 1.4, r * 0.7, 3);
  ctx.arc(cx - r * 0.45, cy - r * 1.5, r * 0.38, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.45, cy - r * 1.5, r * 0.38, 0, Math.PI * 2);
  ctx.arc(cx, cy - r * 1.75, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#05050a";
  ctx.fillRect(cx - 4 + look[0], cy - 4 + look[1], 2.5, 3.5);
  ctx.fillRect(cx + 2 + look[0], cy - 4 + look[1], 2.5, 3.5);
  const chew = 1 + 3 * Math.abs(Math.sin(now / 95));
  ctx.beginPath();
  ctx.ellipse(cx + look[0] * 0.5, cy + 4 + look[1] * 0.5, 4.5, chew, 0, 0, Math.PI * 2);
  ctx.fill();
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
      // The glutton glides towards the tile he is about to take; the guests, whose next step isn't known, glide from the last one.
      const ahead = s.status === "playing" && startedRef.current && s.freeze <= 0 ? stepAhead(s) : { x: 0, y: 0 };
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
      const anim = { player: { x: s.player.x + ahead.x * pk, y: s.player.y + ahead.y * pk }, guests };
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
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#ffcc29]">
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
        <canvas ref={canvas} width={SIZE * T} height={SIZE * T} className="block w-full" aria-label="Écran du Glouton" />
        {!started && !hud.over && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4 text-center">
            <p className="animate-pulse text-3xl uppercase tracking-widest text-[#e8e8f4]">Appuie sur une flèche</p>
          </div>
        )}
        <PauseCurtain paused={paused} onResume={resume} />
        {hud.over && (
          <Curtain title="Game over" lines={[`${hud.score} points`, `niveau ${hud.level}`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow
        left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />}
        right={
          <button type="button" onClick={table} disabled={hud.tables <= 0} aria-label="Renverser une table" className="grid h-16 min-w-16 place-items-center rounded-lg border-2 border-[#b9722e] px-2 text-lg uppercase leading-tight tracking-widest text-[#e8c488] disabled:opacity-40">
            Table
            <span className="text-2xl">{hud.tables}</span>
          </button>
        }
      >
        <DPad onDir={dir} />
      </PadRow>
    </div>
  );
}
