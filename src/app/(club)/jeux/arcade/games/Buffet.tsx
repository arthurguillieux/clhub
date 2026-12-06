"use client";

import { useEffect, useRef, useState } from "react";
import { CELL, COLS, GUESTS, H, MAX_LEVEL, PATH_CELLS, POINTS_FOR_DRAW, ROWS, START_LIVES, TOWERS, W, WAVES, advance, build, callWave, canBuild, newDefense, pointAt, rangeOf, scoreOf, sell, towerAt, upgrade, upgradeCost, type Defense, type TowerKind } from "@/modules/arcade/domain/defense";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const KINDS: TowerKind[] = ["squirt", "pie", "ice"];

function draw(ctx: CanvasRenderingContext2D, s: Defense, sel: { c: number; r: number } | null, pick: TowerKind, hover: { c: number; r: number } | null) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#05050a";
  ctx.fillRect(0, 0, W, H);
  // the squares of the room, and the road the guests take
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * CELL, 0);
    ctx.lineTo(c * CELL, H);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * CELL);
    ctx.lineTo(W, r * CELL);
    ctx.stroke();
  }
  ctx.fillStyle = "#1a1530";
  for (const k of PATH_CELLS) {
    const [c, r] = k.split(",").map(Number) as [number, number];
    ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
  }
  ctx.strokeStyle = "#3b2f66";
  ctx.lineWidth = 2;
  ctx.beginPath();
  POINTS_FOR_DRAW.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.setLineDash([6, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  // the buffet, where the path ends
  const end = POINTS_FOR_DRAW[POINTS_FOR_DRAW.length - 1]!;
  ctx.fillStyle = "#ffcc29";
  ctx.shadowColor = "#ffcc29";
  ctx.shadowBlur = 12;
  ctx.fillRect(end.x - 16, end.y - 4, 32, 14);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff3ec9";
  ctx.beginPath();
  ctx.arc(end.x - 7, end.y - 8, 5, 0, Math.PI * 2);
  ctx.arc(end.x + 7, end.y - 8, 5, 0, Math.PI * 2);
  ctx.fill();
  // range of the selected tower, or of what is about to be built
  const ring = (cx: number, cy: number, range: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  if (sel) {
    const t = towerAt(s, sel.c, sel.r);
    if (t) ring(t.c * CELL + CELL / 2, t.r * CELL + CELL / 2, rangeOf(t), TOWERS[t.kind].color);
  } else if (hover && canBuild(s, hover.c, hover.r)) {
    ring(hover.c * CELL + CELL / 2, hover.r * CELL + CELL / 2, TOWERS[pick].range, TOWERS[pick].color);
  }
  // towers
  for (const t of s.towers) {
    const spec = TOWERS[t.kind];
    const x = t.c * CELL + CELL / 2;
    const y = t.r * CELL + CELL / 2;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#0b0b18";
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = spec.color;
    if (t.kind === "squirt") ctx.fillRect(x - 2, y - 10, 4, 12);
    else if (t.kind === "pie") {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(x - 6, y - 6, 12, 12);
    }
    for (let i = 0; i < t.level; i++) ctx.fillRect(x - 8 + i * 6, y + 17, 4, 3);
    if (sel && sel.c === t.c && sel.r === t.r) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(t.c * CELL + 2, t.r * CELL + 2, CELL - 4, CELL - 4);
    }
  }
  // the guests, with a life bar
  for (const g of s.guests) {
    const p = pointAt(g.dist);
    const spec = GUESTS[g.kind];
    const r = g.kind === "tank" ? 11 : g.kind === "runner" ? 7 : 9;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = g.slow > 0 ? "#b8ffe4" : spec.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#05050a";
    ctx.fillRect(p.x - 4, p.y - 3, 2, 3);
    ctx.fillRect(p.x + 2, p.y - 3, 2, 3);
    ctx.fillStyle = "#222";
    ctx.fillRect(p.x - 10, p.y - r - 7, 20, 3);
    ctx.fillStyle = "#39ffb0";
    ctx.fillRect(p.x - 10, p.y - r - 7, 20 * Math.max(0, g.hp / g.maxHp), 3);
  }
  // the shots
  for (const sh of s.shots) {
    ctx.strokeStyle = sh.color;
    ctx.globalAlpha = Math.min(1, sh.ttl / 0.14);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sh.x1, sh.y1);
    ctx.lineTo(sh.x2, sh.y2);
    ctx.stroke();
    if (sh.splash) {
      ctx.beginPath();
      ctx.arc(sh.x2, sh.y2, sh.splash, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

/** What the page shows, copied out of the game's own state when it changes (the game itself lives in a ref). */
function snapshot(s: Defense, sel: { c: number; r: number } | null) {
  const t = sel ? towerAt(s, sel.c, sel.r) : null;
  return { money: s.money, lives: s.lives, wave: s.wave, nextIn: s.nextIn, status: s.status, kills: s.kills, score: scoreOf(s), t: s.t, tower: t ? { kind: t.kind, level: t.level, spent: t.spent } : null };
}

export function Buffet({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Defense>(newDefense());
  const startedRef = useRef(false);
  const sel = useRef<{ c: number; r: number } | null>(null);
  const pickRef = useRef<TowerKind>("squirt");
  const hover = useRef<{ c: number; r: number } | null>(null);
  const sentRef = useRef(false);
  const [started, setStarted] = useState(false);
  const [pick, setPick] = useState<TowerKind>("squirt");
  const [view, setView] = useState(() => snapshot(newDefense(), null));
  const sig = useRef("");
  const { result, submit, reset } = useScore("buffet");
  const over = view.status !== "playing";
  useGameLock(started && !over);
  const { paused, pausedRef, toggle, resume } = usePause(started && !over);

  const refresh = () => setView(snapshot(game.current, sel.current));

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = game.current;
      if (startedRef.current && !pausedRef.current) advance(s, dt);
      const t = sel.current ? towerAt(s, sel.current.c, sel.current.r) : null;
      if (sel.current && !t) sel.current = null;
      const next = `${s.money}|${s.lives}|${s.wave}|${s.status}|${s.towers.length}|${Math.ceil(s.nextIn)}|${t?.level ?? 0}|${s.kills}`;
      if (next !== sig.current) {
        sig.current = next;
        refresh();
      }
      if (s.status !== "playing" && !sentRef.current) {
        sentRef.current = true;
        const score = scoreOf(s);
        if (score > 0) void submit(score, { level: s.wave, seconds: Math.round(s.t) });
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, s, sel.current, pickRef.current, hover.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [submit, pausedRef]);

  const cellAt = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    return { c: Math.floor(((e.clientX - rect.left) / rect.width) * COLS), r: Math.floor(((e.clientY - rect.top) / rect.height) * ROWS) };
  };
  const begin = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      setStarted(true);
    }
  };
  const onPress = (e: React.PointerEvent) => {
    if (pausedRef.current || game.current.status !== "playing") return;
    const { c, r } = cellAt(e);
    const s = game.current;
    const t = towerAt(s, c, r);
    if (t) sel.current = { c, r };
    else if (canBuild(s, c, r) && build(s, pickRef.current, c, r)) {
      begin();
      sel.current = { c, r };
    } else sel.current = null;
    refresh();
  };

  function again() {
    game.current = newDefense();
    startedRef.current = false;
    sentRef.current = false;
    sel.current = null;
    sig.current = "";
    setView(snapshot(game.current, null));
    setStarted(false);
    resume();
    reset();
  }

  const s = view;
  const selected = view.tower;
  const btn = "grid min-h-16 select-none place-items-center rounded-lg border-2 px-2 text-center text-lg uppercase leading-tight tracking-wider [touch-action:none]";
  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#ff7a29]">
        <span className="whitespace-nowrap">
          <span className="text-[#ffcc29]">●</span> <span className="tabular-nums text-[#e8e8f4]">{s.money}</span>
        </span>
        <span className="whitespace-nowrap">
          Vague <span className="tabular-nums text-[#e8e8f4]">{Math.max(1, s.wave)}</span>/{WAVES}
        </span>
        <span aria-label={`${s.lives} vies`} className="whitespace-nowrap text-[#ff4d5e]">
          ♥ <span className="tabular-nums text-[#e8e8f4]">{s.lives}</span>/{START_LIVES}
        </span>
      </div>
      <p className="bg-black px-4 text-center text-xl">
        <HiLine best={best} score={s.score} />
      </p>
      <div className="relative" style={{ touchAction: "none" }}>
        <canvas
          ref={canvas}
          width={W}
          height={H}
          className="block w-full"
          aria-label="Écran de la défense du buffet"
          onPointerDown={onPress}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse") hover.current = cellAt(e);
          }}
          onPointerLeave={() => (hover.current = null)}
        />
        <PauseCurtain paused={paused} onResume={resume} />
        {!started && !over && <p className="pointer-events-none absolute inset-x-0 top-[44%] animate-pulse px-4 text-center text-2xl uppercase tracking-widest text-[#e8e8f4]">Touche une case pour poser une tour</p>}
        {over && (
          <Curtain title={s.status === "won" ? "Buffet sauvé !" : "Buffet pillé…"} lines={[`${s.score} points`, `vague ${s.wave}/${WAVES} · ${s.kills} invités arrêtés`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 bg-black px-3 pt-3">
        {KINDS.map((k) => {
          const spec = TOWERS[k];
          const on = pick === k;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              aria-label={`${spec.name}, ${spec.cost} pièces`}
              onClick={() => {
                pickRef.current = k;
                setPick(k);
                sel.current = null;
              }}
              className={btn}
              style={{ borderColor: on ? spec.color : "#2d2d52", color: spec.color, background: on ? `${spec.color}22` : "#12122a", opacity: s.money >= spec.cost ? 1 : 0.5 }}
            >
              <span className="text-base">{spec.name}</span>
              <span className="text-xl text-[#ffcc29]">● {spec.cost}</span>
            </button>
          );
        })}
      </div>
      <p className="bg-black px-3 pt-2 text-center text-lg text-[#8a8aa8]">{TOWERS[pick].blurb}</p>
      <PadRow
        left={<PauseButton show={started && !over} paused={paused} onToggle={toggle} />}
        right={
          selected ? (
            <div className="flex flex-col gap-1">
              <button type="button" disabled={selected.level >= MAX_LEVEL || s.money < upgradeCost(selected.kind, selected.level)} onClick={() => { const t = sel.current && towerAt(game.current, sel.current.c, sel.current.r); if (t) upgrade(game.current, t); refresh(); }} className={`${btn} min-h-12 border-[#39ffb0] text-[#39ffb0] disabled:opacity-40`}>
                {selected.level >= MAX_LEVEL ? "Niveau max" : `Améliorer ● ${upgradeCost(selected.kind, selected.level)}`}
              </button>
              <button type="button" onClick={() => { const t = sel.current && towerAt(game.current, sel.current.c, sel.current.r); if (t) sell(game.current, t); sel.current = null; refresh(); }} className={`${btn} min-h-12 border-[#2d2d52] text-[#e8e8f4]`}>
                Revendre ● {Math.round(selected.spent * 0.6)}
              </button>
            </div>
          ) : null
        }
      >
        <button
          type="button"
          disabled={over || s.wave >= WAVES}
          onClick={() => {
            begin();
            callWave(game.current);
            refresh();
          }}
          className={`${btn} min-w-32 border-[#ff7a29] text-[#ff7a29] disabled:opacity-40`}
        >
          {s.wave === 0 ? "Lancer la 1re vague" : s.wave >= WAVES ? "Dernière vague" : `Vague suivante dans ${Math.max(0, Math.ceil(s.nextIn))} s`}
        </button>
      </PadRow>
    </div>
  );
}
