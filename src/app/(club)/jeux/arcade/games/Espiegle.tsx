"use client";

import { useEffect, useRef, useState } from "react";
import { COLS, H, MAX_LEVEL, POWERS, ROWS, START_LIVES, TOWERS, W, advance, build, callWave, canCall, canBuild, costOf, newDefense, offerTreat, shoutHot, scoreOf, sell, towerAt, upgrade, upgradeCost, waveNews, waveSummary, type Defense, type Power, type TowerKind } from "@/modules/arcade/domain/defense";
import { Banner, Curtain, HiLine, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";
import { DENSITY, drawPortrait, drawPower, drawScene, drawTower, newStage, play, type Stage } from "./espiegleArt";

const KINDS: TowerKind[] = ["joke", "dish", "drink"];

/** A small drawing from the game, on a button or in the list of who comes next. `paint` must not change between renders. */
function Picture({ paint, className }: { paint: (g: CanvasRenderingContext2D) => void; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 132, 132);
    g.setTransform(3, 0, 0, 3, 63, 72);
    g.lineJoin = "round";
    paint(g);
  }, [paint]);
  return <canvas ref={ref} width={132} height={132} aria-hidden className={`shrink-0 ${className}`} />;
}
const TOWER_PAINT: Record<TowerKind, (g: CanvasRenderingContext2D) => void> = { joke: (g) => drawTower(g, "joke", 1, -0.25, 0, 0), dish: (g) => drawTower(g, "dish", 1, -0.25, 0, 0), drink: (g) => drawTower(g, "drink", 1, -0.25, 0, 0) };
const POWER_PAINT: Record<Power, (g: CanvasRenderingContext2D) => void> = { treat: (g) => drawPower(g, "treat"), hot: (g) => drawPower(g, "hot") };
/** Each wave's customers with their drawing, worked out once per wave (the service has no last one). */
const NEXT = new Map<number, ReturnType<typeof portraits>>();
function nextUp(n: number) {
  if (!NEXT.has(n)) NEXT.set(n, portraits(n));
  return NEXT.get(n)!;
}
const portraits = (n: number) =>
  waveSummary(n).map(({ kind, mood, count }) => ({
    key: `${kind}-${mood}`,
    count,
    paint: (g: CanvasRenderingContext2D) => {
      g.translate(-1, 19);
      const k = kind === "tank" ? 0.75 : mood === "blase" ? 0.82 : 1;
      g.scale(k, k);
      drawPortrait(g, kind, mood);
    },
  }));

/** What the page shows, copied out of the game's own state when it changes (the game itself lives in a ref). */
function snapshot(s: Defense, sel: { c: number; r: number } | null) {
  const t = sel ? towerAt(s, sel.c, sel.r) : null;
  return { money: s.money, lives: s.lives, wave: s.wave, served: s.served, nextIn: s.nextIn, entering: s.queue.length > 0, canCall: canCall(s), status: s.status, kills: s.kills, score: scoreOf(s), t: s.t, tower: t ? { kind: t.kind, level: t.level, spent: t.spent } : null, costs: { joke: costOf(s, "joke"), dish: costOf(s, "dish"), drink: costOf(s, "drink") }, wait: { treat: Math.ceil(s.wait.treat), hot: Math.ceil(s.wait.hot) } };
}

export function Espiegle({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Defense>(newDefense());
  const stage = useRef<Stage>(newStage());
  const startedRef = useRef(false);
  const sel = useRef<{ c: number; r: number } | null>(null);
  const pickRef = useRef<TowerKind>("joke");
  const hover = useRef<{ c: number; r: number } | null>(null);
  /** The tray is in hand: the next touch of the room sets it down. */
  const offeringRef = useRef(false);
  const [offering, setOffering] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const sentRef = useRef(false);
  const [started, setStarted] = useState(false);
  const [pick, setPick] = useState<TowerKind>("joke");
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
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      const s = game.current;
      if (startedRef.current && !pausedRef.current) advance(s, dt);
      const t = sel.current ? towerAt(s, sel.current.c, sel.current.r) : null;
      if (sel.current && !t) sel.current = null;
      const next = `${s.money}|${s.lives}|${s.wave}|${s.served}|${s.queue.length > 0}|${canCall(s)}|${s.status}|${s.towers.length}|${Math.ceil(s.nextIn)}|${t?.level ?? 0}|${s.kills}|${scoreOf(s)}|${Math.ceil(s.wait.treat)}|${Math.ceil(s.wait.hot)}`;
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
      if (ctx) drawScene(ctx, s, stage.current, sel.current, pickRef.current, hover.current, offeringRef.current ? pointer.current : null);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [submit, pausedRef]);

  const pointAtEvent = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
  };
  const cellAt = (e: React.PointerEvent) => {
    const p = pointAtEvent(e);
    return { c: Math.floor((p.x / W) * COLS), r: Math.floor((p.y / H) * ROWS) };
  };
  const hold = (on: boolean) => {
    offeringRef.current = on;
    if (!on) pointer.current = null;
    setOffering(on);
  };
  const begin = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      setStarted(true);
    }
  };
  const onPress = (e: React.PointerEvent) => {
    if (pausedRef.current || game.current.status !== "playing") return;
    const s = game.current;
    if (offeringRef.current) {
      const p = pointAtEvent(e);
      offerTreat(s, p.x, p.y);
      hold(false);
      refresh();
      return;
    }
    const { c, r } = cellAt(e);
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
    hold(false);
    setView(snapshot(game.current, null));
    setStarted(false);
    resume();
    reset();
  }

  const s = view;
  const selected = view.tower;
  const comes = s.wave + 1;
  const btn = "select-none rounded-xl border-2 px-1 text-center text-lg uppercase leading-none tracking-wider [touch-action:none] disabled:opacity-40";
  return (
    <div className="bg-[#012a14]">
      <div className="flex items-center justify-between gap-2 px-4 pt-2 text-xl uppercase tracking-wider text-[#f0b27c] sm:text-2xl sm:tracking-widest">
        <span className="whitespace-nowrap">
          <span className="text-[#ffd34d]">●</span> <span className="tabular-nums text-[#fff3dc]">{s.money}</span>
        </span>
        <span className="whitespace-nowrap">
          Tablée <span className="tabular-nums text-[#fff3dc]">{Math.max(1, s.wave)}</span>
        </span>
        <span aria-label={`${s.lives} étoiles`} className="whitespace-nowrap text-[#ffd34d]">
          ★ <span className="tabular-nums text-[#fff3dc]">{s.lives}</span>/{START_LIVES}
        </span>
      </div>
      <p className="flex items-center justify-between gap-2 px-4 pb-1 text-xl uppercase leading-tight tracking-wider text-[#f0b27c]">
        <span className="whitespace-nowrap">
          Score <span className="tabular-nums text-[#fff3dc]" data-testid="espiegle-score">{new Intl.NumberFormat("fr-FR").format(s.score)}</span>
        </span>
        <HiLine best={best} score={s.score} />
      </p>
      <div className="md:flex">
        <div className="relative md:min-w-0 md:flex-1" style={{ touchAction: "none" }}>
          <canvas
            ref={canvas}
            width={W * DENSITY}
            height={H * DENSITY}
            className="block w-full"
            aria-label="La salle du restaurant"
            onPointerDown={onPress}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              hover.current = cellAt(e);
              pointer.current = pointAtEvent(e);
            }}
            onPointerLeave={() => {
              hover.current = null;
              pointer.current = null;
            }}
          />
          <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
          {!started && !over && <p className="pointer-events-none absolute inset-x-6 top-[42%] rounded-xl bg-[#012a14]/85 px-4 py-3 text-center text-2xl uppercase leading-tight tracking-widest text-[#fff3c4]">Des clients grognons ! Touche une case pour les dérider</p>}
          {over && (
            <Curtain title="Plus une étoile…" lines={[`${s.score} points`, `${s.kills} client${s.kills > 1 ? "s repartis" : " reparti"} avec le sourire`, s.served === 0 ? "aucune tablée servie" : `${s.served} tablée${s.served > 1 ? "s servies" : " servie"}`]} onAgain={again}>
              <Banner result={result} />
            </Curtain>
          )}
        </div>

        {/* Under the room on a phone, beside it on a computer. Its height never changes: the cabinet would resize mid-game. */}
        <div className="flex flex-col gap-2 p-2 md:w-56 md:shrink-0 md:p-3">
          <div className="flex h-16 flex-col justify-center gap-0.5 rounded-xl bg-[#024520] px-1 text-center md:h-24" data-next-wave="">
            <span className="flex items-center justify-center gap-1 md:gap-0">
              {nextUp(comes).map((g) => (
                <span key={g.key} className="flex items-center text-lg leading-none text-[#fff3dc] md:flex-col md:text-base">
                  <Picture paint={g.paint} className="-mx-0.5 h-7 w-7 md:mx-0 md:h-8 md:w-8" />
                  {g.count}
                </span>
              ))}
            </span>
            <span className="text-base leading-none text-[#ffc79a]">
              Tablée {comes} · {waveNews(comes)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
            {KINDS.map((k) => {
              const spec = TOWERS[k];
              const on = pick === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${spec.name}, ${s.costs[k]} pièces`}
                  onClick={() => {
                    pickRef.current = k;
                    setPick(k);
                    hold(false);
                    sel.current = null;
                    refresh();
                  }}
                  className={`${btn} flex flex-col items-center gap-1 py-1 md:min-h-20 md:justify-center`}
                  style={{ borderColor: on ? spec.color : `${spec.color}66`, color: "#fff3dc", background: on ? `${spec.color}40` : "#024520", opacity: s.money >= s.costs[k] ? 1 : 0.55 }}
                >
                  <span className="flex items-center gap-1">
                    <Picture paint={TOWER_PAINT[k]} className="h-9 w-9 md:h-12 md:w-12" />
                    <span className="whitespace-nowrap text-xl tracking-normal text-[#ffd34d]">● {s.costs[k]}</span>
                  </span>
                  <span className="text-base leading-none tracking-normal">{spec.name}</span>
                  <span className="text-base leading-none tracking-normal" style={{ color: spec.color }}>
                    {spec.does}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="grid h-12 grid-cols-2 gap-2 md:h-24 md:grid-cols-1">
            {offering ? (
              <p className="col-span-full self-center text-center text-xl leading-tight text-[#ffd08a]">{POWERS.treat.blurb}</p>
            ) : selected ? (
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
                  <span className="block text-base leading-none tracking-normal" style={{ color: TOWERS[selected.kind].color }}>
                    {TOWERS[selected.kind].name}
                  </span>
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
                  className={`${btn} border-[#2f7350] text-[#fff3dc]`}
                >
                  Retirer ● {Math.round(selected.spent * 0.6)}
                </button>
              </>
            ) : (
              <p className="col-span-full self-center text-center text-xl leading-tight text-[#c4dccb]">{TOWERS[pick].blurb}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 md:mt-auto">
            <PauseButton show={started && !over} paused={paused} onToggle={toggle} />
            {(["treat", "hot"] as const).map((p) => {
              const wait = s.wait[p];
              return (
                <button
                  key={p}
                  type="button"
                  disabled={!started || over || paused || wait > 0}
                  aria-label={wait > 0 ? `${POWERS[p].name}, prêt dans ${wait} s` : POWERS[p].name}
                  aria-pressed={p === "treat" ? offering : undefined}
                  title={POWERS[p].blurb}
                  onClick={() => {
                    if (p === "treat") hold(!offeringRef.current);
                    else shoutHot(game.current);
                    refresh();
                  }}
                  className={`${btn} relative grid h-16 w-14 place-items-center overflow-hidden !px-0 md:flex-1 ${p === "treat" && offering ? "border-[#ffd08a] bg-[#ff9a3d]/40" : "border-[#ff9a3d] bg-[#ff9a3d]/15"} text-[#ffe9c4]`}
                >
                  <Picture paint={POWER_PAINT[p]} className="h-10 w-10" />
                  <span className="text-base leading-none tracking-normal">{wait > 0 ? `${wait} s` : POWERS[p].name}</span>
                  {wait > 0 && <span aria-hidden className="absolute inset-x-0 bottom-0 bg-black/45" style={{ height: `${(wait / POWERS[p].every) * 100}%` }} />}
                </button>
              );
            })}
            <button
              type="button"
              disabled={over || !s.canCall}
              onClick={() => {
                begin();
                callWave(game.current);
                refresh();
              }}
              className={`${btn} h-16 min-w-0 flex-1 border-[#ff9f5a] bg-[#ff9f5a]/15 text-[#ffc79a] md:h-14 md:flex-none md:basis-full`}
            >
              {s.wave === 0 ? "Ouvrir le restaurant" : s.entering ? "Tablée suivante" : `Tablée suivante ${Math.max(0, Math.ceil(s.nextIn))}\u00a0s`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
