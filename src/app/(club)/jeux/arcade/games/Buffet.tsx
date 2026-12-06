"use client";

import { useEffect, useRef, useState } from "react";
import { COLS, MAX_LEVEL, H, ROWS, START_LIVES, TOWERS, W, WAVES, advance, build, callWave, canBuild, newDefense, scoreOf, sell, towerAt, upgrade, upgradeCost, type Defense, type TowerKind } from "@/modules/arcade/domain/defense";
import { Banner, Curtain, HiLine, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";
import { DENSITY, drawScene, drawTower, newStage, play, type Stage } from "./buffetArt";

const KINDS: TowerKind[] = ["squirt", "pie", "ice"];

/** The tower's own drawing, on its button. */
function TowerPicture({ kind }: { kind: TowerKind }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.setTransform(3, 0, 0, 3, 63, 72);
    g.clearRect(-30, -30, 60, 60);
    g.lineJoin = "round";
    drawTower(g, kind, 1, -0.25, 0, 0);
  }, [kind]);
  return <canvas ref={ref} width={132} height={132} aria-hidden className="h-9 w-9 shrink-0 md:h-14 md:w-14" />;
}

/** What the page shows, copied out of the game's own state when it changes (the game itself lives in a ref). */
function snapshot(s: Defense, sel: { c: number; r: number } | null) {
  const t = sel ? towerAt(s, sel.c, sel.r) : null;
  return { money: s.money, lives: s.lives, wave: s.wave, nextIn: s.nextIn, status: s.status, kills: s.kills, score: scoreOf(s), t: s.t, tower: t ? { kind: t.kind, level: t.level, spent: t.spent } : null };
}

export function Buffet({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Defense>(newDefense());
  const stage = useRef<Stage>(newStage());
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
      play(stage.current, s, pausedRef.current ? 0 : dt);
      if (ctx) drawScene(ctx, s, stage.current, sel.current, pickRef.current, hover.current);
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
    stage.current = newStage();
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
  const btn = "select-none rounded-xl border-2 px-1 text-center text-lg uppercase leading-none tracking-wider [touch-action:none] disabled:opacity-40";
  return (
    <div className="bg-[#1b1030]">
      <div className="flex items-center justify-between gap-2 px-4 pt-2 text-xl uppercase tracking-wider text-[#ffb36b] sm:text-2xl sm:tracking-widest">
        <span className="whitespace-nowrap">
          <span className="text-[#ffd34d]">●</span> <span className="tabular-nums text-[#fff3dc]">{s.money}</span>
        </span>
        <span className="whitespace-nowrap">
          Vague <span className="tabular-nums text-[#fff3dc]">{Math.max(1, s.wave)}</span>/{WAVES}
        </span>
        <span aria-label={`${s.lives} vies`} className="whitespace-nowrap text-[#ff6f91]">
          ♥ <span className="tabular-nums text-[#fff3dc]">{s.lives}</span>/{START_LIVES}
        </span>
      </div>
      <p className="px-4 pb-1 text-center text-xl leading-tight">
        <HiLine best={best} score={s.score} />
      </p>
      <div className="md:flex">
        <div className="relative md:min-w-0 md:flex-1" style={{ touchAction: "none" }}>
          <canvas
            ref={canvas}
            width={W * DENSITY}
            height={H * DENSITY}
            className="block w-full"
            aria-label="Écran de la défense du buffet"
            onPointerDown={onPress}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse") hover.current = cellAt(e);
            }}
            onPointerLeave={() => (hover.current = null)}
          />
          <PauseCurtain paused={paused} onResume={resume} />
          {!started && !over && <p className="pointer-events-none absolute inset-x-6 top-[42%] rounded-xl bg-[#2a1533]/85 px-4 py-3 text-center text-2xl uppercase leading-tight tracking-widest text-[#fff3c4]">Touche une case pour poser une tour</p>}
          {over && (
            <Curtain title={s.status === "won" ? "Buffet sauvé !" : "Buffet pillé…"} lines={[`${s.score} points`, `vague ${s.wave}/${WAVES} · ${s.kills} invités arrêtés`]} onAgain={again}>
              <Banner result={result} />
            </Curtain>
          )}
        </div>

        {/* Under the room on a phone, beside it on a computer. Its height never changes: the cabinet would resize mid-game. */}
        <div className="flex flex-col gap-2 p-3 md:w-52 md:shrink-0">
          <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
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
                    refresh();
                  }}
                  className={`${btn} flex flex-col items-center gap-1 py-1.5 md:min-h-24 md:justify-center`}
                  style={{ borderColor: on ? spec.color : "#4a3566", color: "#fff3dc", background: on ? `${spec.color}33` : "#2a1a45", opacity: s.money >= spec.cost ? 1 : 0.55 }}
                >
                  <span className="flex items-center gap-1">
                    <TowerPicture kind={k} />
                    <span className="whitespace-nowrap text-xl tracking-normal text-[#ffd34d]">● {spec.cost}</span>
                  </span>
                  <span className="text-base leading-none tracking-normal">{spec.name}</span>
                </button>
              );
            })}
          </div>
          <div className="grid h-14 grid-cols-2 gap-2 md:h-32 md:grid-cols-1">
            {selected ? (
              <>
                <button
                  type="button"
                  disabled={selected.level >= MAX_LEVEL || s.money < upgradeCost(selected.kind, selected.level)}
                  onClick={() => {
                    const t = sel.current && towerAt(game.current, sel.current.c, sel.current.r);
                    if (t) upgrade(game.current, t);
                    refresh();
                  }}
                  className={`${btn} border-[#7fe05a] bg-[#7fe05a]/15 text-[#b6f59a]`}
                >
                  {selected.level >= MAX_LEVEL ? "Niveau max" : `Améliorer ● ${upgradeCost(selected.kind, selected.level)}`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = sel.current && towerAt(game.current, sel.current.c, sel.current.r);
                    if (t) sell(game.current, t);
                    sel.current = null;
                    refresh();
                  }}
                  className={`${btn} border-[#4a3566] text-[#fff3dc]`}
                >
                  Revendre ● {Math.round(selected.spent * 0.6)}
                </button>
              </>
            ) : (
              <p className="col-span-full self-center text-center text-xl leading-tight text-[#c3b2dc]">{TOWERS[pick].blurb}</p>
            )}
          </div>
          <div className="flex h-16 gap-2 md:mt-auto">
            <PauseButton show={started && !over} paused={paused} onToggle={toggle} />
            <button
              type="button"
              disabled={over || s.wave >= WAVES}
              onClick={() => {
                begin();
                callWave(game.current);
                refresh();
              }}
              className={`${btn} min-w-0 flex-1 border-[#ff9f5a] bg-[#ff9f5a]/15 text-[#ffc79a]`}
            >
              {s.wave === 0 ? "Lancer la 1re vague" : s.wave >= WAVES ? "Dernière vague" : `Vague suivante dans ${Math.max(0, Math.ceil(s.nextIn))} s`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
