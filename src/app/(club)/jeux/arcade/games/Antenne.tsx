"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LANES, LIVES, PROGRAMMES, SLOTS, clockOf, hop, newShow, onLane, step, type Dir, type Event, type Show } from "@/modules/arcade/domain/antenne";
import { Banner, Curtain, DPad, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";
import { CH, CW, LOOKS, loadArt, type Look } from "./antenneArt";

const W = CW * 9;
const H = CH * 13;
const DENSITY = 3;
const COLOR = "#ff8ad4";
const HOP_MS = 110;
type Art = ReturnType<typeof loadArt>;

/** The little jump on screen: the rules move at once, the picture follows. */
interface Jump {
  dx: number;
  dy: number;
  at: number;
  back: boolean;
}

function draw(ctx: CanvasRenderingContext2D, art: Art, s: Show, now: number, jump: Jump, flash: { text: string; until: number } | null) {
  ctx.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
  ctx.fillStyle = "#23232f";
  ctx.fillRect(0, 0, W, H);
  const put = (look: Look, x: number, y: number, flip = false) => {
    const img = art[look];
    if (!img) return;
    const { w, h } = LOOKS[look];
    if (!flip) return ctx.drawImage(img, x, y, w, h);
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  };
  put("backdrop", 0, 0);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // The grid of the evening: five little screens.
  SLOTS.forEach((c, i) => {
    const done = s.filled[i];
    const x = c * CW + 2;
    ctx.fillStyle = "#05060c";
    ctx.beginPath();
    ctx.roundRect(x, 2, CW - 4, CH - 5, 5);
    ctx.fill();
    const glow = ctx.createLinearGradient(0, 4, 0, CH - 5);
    glow.addColorStop(0, done ? "#ff6b7a" : "#3a3d6b");
    glow.addColorStop(1, done ? "#b3203a" : "#1d1f3a");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.roundRect(x + 2.5, 4.5, CW - 9, CH - 10, 3);
    ctx.fill();
    ctx.strokeStyle = done ? "#ffd0d6" : `rgba(255,138,212,${0.55 + 0.4 * Math.sin(now / 280 + i)})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.fillText(PROGRAMMES[i]!, x + CW / 2 - 2, done ? 15 : CH / 2);
    if (done) {
      ctx.font = "600 8px system-ui, sans-serif";
      ctx.fillText("● ANTENNE", x + CW / 2 - 2, 27);
    }
  });

  ctx.font = "700 10px system-ui, sans-serif";
  for (const [row, label] of [[6, "RÉGIE · ON SOUFFLE"], [12, "LOGES · DÉPART"]] as const) {
    const wide = ctx.measureText(label).width + 18;
    ctx.fillStyle = "rgba(8,8,16,0.72)";
    ctx.beginPath();
    ctx.roundRect(W - wide - 6, row * CH + CH / 2 - 9, wide, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#d7d9f5";
    ctx.fillText(label, W - wide / 2 - 6, row * CH + CH / 2 + 0.5);
  }

  for (const lane of LANES) {
    const look = (lane.look === "praticable" ? `praticable${lane.len}` : lane.look) as Look;
    for (const x of onLane(lane, s.phase)) put(look, x * CW, lane.row * CH, lane.look !== "praticable" && lane.speed < 0);
  }

  const t = Math.min(1, (now - jump.at) / HOP_MS);
  const x = (s.x + jump.dx * (1 - t)) * CW;
  const y = (s.row + jump.dy * (1 - t)) * CH - Math.sin(t * Math.PI) * 9;
  put(jump.back ? "back" : "face", x, y - 2);

  if (flash && now < flash.until) {
    ctx.font = "700 17px system-ui, sans-serif";
    const wide = ctx.measureText(flash.text).width + 36;
    ctx.fillStyle = "rgba(10,10,20,0.94)";
    ctx.beginPath();
    ctx.roundRect((W - wide) / 2, 6 * CH + 4, wide, CH - 8, 16);
    ctx.fill();
    ctx.strokeStyle = COLOR;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#ffe27a";
    ctx.fillText(flash.text, W / 2, 6 * CH + CH / 2 + 1);
  }
}

const wordOf = (e: Event) =>
  e.type === "hit" ? "Percuté !" : e.type === "fell" ? "En plein direct !" : e.type === "late" ? "Écran noir !" : e.type === "off" ? "Hors grille !" : e.type === "slot" ? `${PROGRAMMES[e.slot]} à l’heure ! +${e.points}` : "evening" in e ? `Soirée ${e.evening} : on accélère` : "";

const hudOf = (s: Show) => ({ score: s.score, lives: s.lives, evening: s.evening, left: Math.ceil(s.left), tapes: s.tapes, over: s.over });

export function Antenne({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const show = useRef<Show>(newShow());
  const flash = useRef<{ text: string; until: number } | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const jump = useRef<Jump>({ dx: 0, dy: 0, at: 0, back: true });
  const art = useRef<Art>({});
  useEffect(() => {
    art.current = loadArt(DENSITY);
  }, []);
  const startedRef = useRef(false);
  const shown = useRef(hudOf(newShow()));
  const [hud, setHud] = useState(() => hudOf(newShow()));
  const [started, setStarted] = useState(false);
  const { result, submit, reset } = useScore("antenne");
  useGameLock(started && !hud.over);
  const { paused, pausedRef, seconds, toggle, resume } = usePause(started && !hud.over);

  const note = useCallback((events: Event[]) => {
    const e = events.at(-1);
    if (!e) return;
    if (e.type !== "slot" && e.type !== "evening") navigator.vibrate?.(90);
    flash.current = { text: wordOf(e), until: performance.now() + 1100 };
  }, []);

  const press = useCallback(
    (dir: Dir) => {
      if (pausedRef.current || show.current.over) return;
      if (!startedRef.current) {
        startedRef.current = true;
        setStarted(true);
      }
      const from = show.current;
      const r = hop(from, dir);
      show.current = r.show;
      // Back to the dressing rooms (a miss or a delivery): no jump to draw across the whole studio.
      const near = Math.abs(r.show.row - from.row) <= 1;
      jump.current = { dx: near ? from.x - r.show.x : 0, dy: near ? from.row - r.show.row : 0, at: performance.now(), back: dir === "up" };
      note(r.events);
    },
    [note, pausedRef],
  );

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (startedRef.current && !pausedRef.current) {
        const r = step(show.current, dt);
        show.current = r.show;
        note(r.events);
      }
      const s = show.current;
      const next = hudOf(s);
      const prev = shown.current;
      if (next.score !== prev.score || next.lives !== prev.lives || next.left !== prev.left || next.over !== prev.over || next.evening !== prev.evening) {
        if (next.over && !prev.over && next.score > 0) void submit(next.score, { seconds: Math.min(36_000, seconds()) });
        shown.current = next;
        setHud(next);
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, art.current, s, now, jump.current, flash.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [submit, note, pausedRef, seconds]);

  useEffect(() => {
    const map: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    const onKey = (e: KeyboardEvent) => {
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      if (!e.repeat) press(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  // A tap goes forward, a swipe goes its way.
  function up(e: React.PointerEvent) {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < 24) press("up");
    else if (Math.abs(dx) > Math.abs(dy)) press(dx > 0 ? "right" : "left");
    else press(dy > 0 ? "down" : "up");
  }

  function again() {
    show.current = newShow();
    flash.current = null;
    shown.current = hudOf(show.current);
    setHud(shown.current);
    startedRef.current = false;
    setStarted(false);
    resume();
    reset();
  }

  const share = Math.max(0, Math.min(1, hud.left / clockOf(hud.evening)));
  return (
    <div className="select-none">
      <div className="flex items-center justify-between gap-2 bg-black px-4 py-1 text-2xl uppercase tracking-widest" style={{ color: COLOR }}>
        <span className="whitespace-nowrap tabular-nums">
          <span className="text-[#e8e8f4]" data-testid="antenne-score">{hud.score}</span> pts
        </span>
        <span className="whitespace-nowrap text-xl">Soirée {hud.evening}</span>
        <span className="whitespace-nowrap" role="img" aria-label={`${hud.lives} essais sur ${LIVES}`}>
          {"♥".repeat(hud.lives)}
          <span className="text-[#3a3a5c]">{"♥".repeat(LIVES - hud.lives)}</span>
        </span>
      </div>
      <div className="flex items-center gap-2 bg-black px-4 text-lg uppercase text-[#e8e8f4]">
        <span className="whitespace-nowrap tabular-nums">Antenne dans {hud.left} s</span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#23233f]">
          <span className="block h-full rounded-full" style={{ width: `${share * 100}%`, background: share > 0.3 ? COLOR : "#ff4d5e" }} />
        </span>
        <HiLine best={best} score={hud.score} />
      </div>
      <div className="relative" style={{ touchAction: "none" }} onPointerDown={(e) => (touch.current = { x: e.clientX, y: e.clientY })} onPointerUp={up}>
        <canvas ref={canvas} width={W * DENSITY} height={H * DENSITY} className="block w-full" style={{ aspectRatio: `${W} / ${H}` }} aria-label="Le studio" />
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!started && !hud.over && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 p-5 text-center">
            <p className="max-w-80 text-xl text-[#e8e8f4]">
              <span className="block text-3xl uppercase tracking-widest" style={{ color: COLOR }}>
                On est à la bourre
              </span>
              Porte les cinq programmes dans la grille. Évite ce qui roule, et sur le plateau en direct, ne marche que sur les praticables.
              <span className="mt-2 block uppercase">Touche pour avancer</span>
            </p>
          </div>
        )}
        {hud.over && (
          <Curtain title="Fin des programmes" lines={[`${hud.score} points`, `${hud.tapes} programmes à l’heure, soirée ${hud.evening}`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow cross left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />}>
        <DPad onDir={press} />
      </PadRow>
    </div>
  );
}
