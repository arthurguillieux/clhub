"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SIZE, TARGET, move, newGrid, type Dir, type Grid } from "@/modules/arcade/domain/deuxmille";
import { Banner, Curtain, DPad, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const rnd = () => Math.random();
const COLORS: Record<number, string> = { 2: "#8a8aa8", 4: "#29e0ff", 8: "#39ffb0", 16: "#ffcc29", 32: "#ff7a29", 64: "#ff4d5e", 128: "#ff3ec9", 256: "#c04dff", 512: "#5b8bff", 1024: "#b8ffe4", 2048: "#ffffff" };
const KEYS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", z: "up", q: "left" };

export function DeuxMille({ best }: { best: number | null }) {
  // The first deal is fixed (the server and the browser must draw the same page); « Rejouer » deals at random.
  const [grid, setGrid] = useState<Grid>(() => newGrid(() => 0.3));
  const gridRef = useRef(grid);
  const startedAt = useRef<number | null>(null);
  const pausedAt = useRef<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const { result, submit, reset } = useScore("2048");
  const live = grid.moves > 0 && grid.status === "playing";
  useGameLock(live);
  const { paused, pausedRef, toggle, resume } = usePause(live);

  // The clock runs from the first move until the game ends.
  useEffect(() => {
    if (!live || paused) return;
    const t = setInterval(() => setSeconds(Math.min(999, Math.floor((Date.now() - startedAt.current!) / 1000))), 200);
    return () => clearInterval(t);
  }, [live, paused]);

  // What was spent paused is taken off the start.
  useEffect(() => {
    if (paused) pausedAt.current = Date.now();
    else if (pausedAt.current !== null) {
      if (startedAt.current !== null) startedAt.current += Date.now() - pausedAt.current;
      pausedAt.current = null;
    }
  }, [paused]);

  const press = useCallback(
    (dir: Dir) => {
      if (pausedRef.current) return;
      const before = gridRef.current;
      const next = move(before, dir, rnd);
      if (next === before) return;
      startedAt.current ??= Date.now();
      gridRef.current = next;
      setGrid(next);
      if (next.status === "won") {
        const final = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
        setSeconds(final);
        void submit(final);
      } else if (next.status === "lost") setSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
    },
    [pausedRef, submit],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key];
      if (!dir) return;
      e.preventDefault();
      press(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  // One swipe = one move.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]!;
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const t = e.touches[0]!;
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    touch.current = null;
  };

  function again() {
    const fresh = newGrid(rnd);
    gridRef.current = fresh;
    setGrid(fresh);
    setSeconds(0);
    startedAt.current = null;
    resume();
    reset();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#29e0ff]">
        <span className="whitespace-nowrap">
          Temps <span className="tabular-nums text-[#e8e8f4]" data-testid="deuxmille-time">{seconds}</span> s
        </span>
        <span className="text-xl">
          <HiLine best={best} score={0} better="low" unit="s" />
        </span>
      </div>
      <div className="relative bg-black p-3" onTouchStart={onTouchStart} onTouchMove={onTouchMove} style={{ touchAction: "none" }}>
        <div className="grid gap-2 rounded-md border-4 border-[#e8e8f4]/85 bg-[#05050a] p-2" style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }} role="grid" aria-label="Plateau du 2048">
          {grid.cells.map((v, i) => (
            <div
              key={i}
              role="gridcell"
              aria-label={v ? `${v}` : "vide"}
              className="flex aspect-square select-none items-center justify-center rounded-md text-[min(9vw,3.2rem)] leading-none"
              style={{
                color: v ? COLORS[v] : undefined,
                background: v ? "#0b0b18" : "#0f0f1f",
                border: v ? `2px solid ${COLORS[v]}` : "2px solid transparent",
                boxShadow: v ? `0 0 ${grid.merged.includes(i) ? 18 : 8}px ${COLORS[v]}88` : undefined,
                fontSize: v >= 1024 ? "min(7vw,2.4rem)" : v >= 128 ? "min(8vw,2.8rem)" : undefined,
              }}
            >
              {v || ""}
            </div>
          ))}
        </div>
        {grid.moves === 0 && <p className="pt-3 text-center text-xl uppercase tracking-widest text-[#e8e8f4] animate-pulse">Glisse ou appuie sur une flèche : le temps démarre</p>}
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {grid.status !== "playing" && (
          <Curtain title={grid.status === "won" ? `${TARGET} !` : "Bloqué !"} lines={grid.status === "won" ? [`${seconds} secondes`] : ["Plus aucun mouvement… on recommence ?"]} onAgain={again}>
            {grid.status === "won" && <Banner result={result} />}
          </Curtain>
        )}
      </div>
      <PadRow cross left={<PauseButton show={live} paused={paused} onToggle={toggle} />}>
        <DPad onDir={press} />
      </PadRow>
    </div>
  );
}
