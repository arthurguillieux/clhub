"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COLS, LANES, LIVES, PROGRAMMES, ROWS, SLOTS, clockOf, hop, newShow, onLane, step, type Dir, type Event, type Lane, type Show } from "@/modules/arcade/domain/antenne";
import { Banner, Curtain, DPad, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const CW = 48;
const CH = 40;
const W = COLS * CW;
const H = ROWS * CH;
const DENSITY = 2;
const COLOR = "#ff8ad4";
type Ctx = CanvasRenderingContext2D;

const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};
const disc = (ctx: Ctx, x: number, y: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

/** One thing rolling down a corridor, its left edge at x, centred on y, facing its way. */
function thing(ctx: Ctx, look: Lane["look"], x: number, y: number, w: number, way: number) {
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(way, 1);
  const half = w / 2;
  if (look === "voiturette") {
    box(ctx, -half + 4, -9, w - 8, 20, 7, "#f2c14e");
    box(ctx, -half + 14, -16, w * 0.45, 10, 4, "#fff3cf");
    disc(ctx, half - 22, -9, 6, "#f0c39a");
    disc(ctx, half - 7, 2, 3, "#fff");
    for (const dx of [-half + 18, half - 18]) disc(ctx, dx, 12, 6, "#111");
  } else if (look === "camera") {
    box(ctx, -14, -12, 22, 17, 4, "#4a4f5c");
    box(ctx, 8, -9, 11, 11, 3, "#23262e");
    disc(ctx, 19, -4, 5, "#7fd4ff");
    disc(ctx, -8, -14, 4, "#ff4d5e");
    ctx.strokeStyle = "#9aa0ad";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-3, 5);
    ctx.lineTo(-12, 15);
    ctx.moveTo(-3, 5);
    ctx.lineTo(8, 15);
    ctx.stroke();
  } else if (look === "perchman") {
    disc(ctx, -4, 6, 10, "#5c8a5a");
    disc(ctx, -4, -6, 7, "#e0b08a");
    ctx.strokeStyle = "#c9c9d4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(18, -12);
    ctx.stroke();
    box(ctx, 12, -18, 15, 10, 5, "#3b3b46");
  } else if (look === "chariot") {
    // Make-up and costumes on their rail.
    ctx.strokeStyle = "#c9c9d4";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-18, -14, 36, 24);
    ["#e0568f", "#5aa9e6", "#f2c14e", "#8cc474"].forEach((c, i) => box(ctx, -15 + i * 8, -11, 7, 18, 3, c));
    for (const dx of [-14, 14]) disc(ctx, dx, 13, 3.5, "#111");
  } else if (look === "malle") {
    box(ctx, -19, -12, 38, 24, 3, "#2f3340");
    ctx.strokeStyle = "#b9bfcc";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-18, -11, 36, 22);
    for (const [dx, dy] of [[-18, -11], [18, -11], [-18, 11], [18, 11]] as const) disc(ctx, dx, dy, 3, "#dfe3ec");
    box(ctx, -9, -4, 18, 8, 2, "#ff8ad4");
  } else {
    // A rolling platform of the set.
    box(ctx, -half + 2, -14, w - 4, 28, 6, "#b9895a");
    box(ctx, -half + 5, -11, w - 10, 16, 3, "#d7a873");
    ctx.strokeStyle = "rgba(90,52,24,0.45)";
    ctx.lineWidth = 1.5;
    for (let i = -half + CW; i < half - 4; i += CW) {
      ctx.beginPath();
      ctx.moveTo(i, -11);
      ctx.lineTo(i, 5);
      ctx.stroke();
    }
    for (const dx of [-half + 11, half - 11]) disc(ctx, dx, 12, 3.5, "#1d1d24");
  }
  ctx.restore();
}

/** The runner: headset on, tape under the arm. */
function runner(ctx: Ctx, x: number, y: number) {
  box(ctx, x - 12, y - 2, 24, 17, 8, "#ff8ad4");
  disc(ctx, x, y - 6, 10, "#f0c39a");
  ctx.fillStyle = "#5a3a2a";
  ctx.beginPath();
  ctx.arc(x, y - 7, 10.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y - 7, 12.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  for (const dx of [-11, 11]) disc(ctx, x + dx, y - 6, 3.5, "#fff");
  ctx.fillStyle = "#1d1614";
  ctx.fillRect(x - 4, y - 6, 2, 3);
  ctx.fillRect(x + 2, y - 6, 2, 3);
  box(ctx, x + 5, y + 2, 14, 10, 2, "#161622");
  box(ctx, x + 7, y + 4, 10, 3, 1, "#fff");
}

function draw(ctx: Ctx, s: Show, now: number, flash: { text: string; until: number } | null) {
  ctx.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
  ctx.fillStyle = "#23232f";
  ctx.fillRect(0, 0, W, H);
  // The grid of the evening, up top.
  ctx.fillStyle = "#101018";
  ctx.fillRect(0, 0, W, CH);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  SLOTS.forEach((c, i) => {
    const done = s.filled[i];
    box(ctx, c * CW + 2, 3, CW - 4, CH - 6, 6, done ? "#ff4d5e" : "#2a2a44");
    if (!done) {
      ctx.strokeStyle = `rgba(255,138,212,${0.55 + 0.35 * Math.sin(now / 260 + i)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(c * CW + 2, 3, CW - 4, CH - 6, 6);
      ctx.stroke();
    }
    ctx.fillStyle = "#fff";
    ctx.font = "700 11px sans-serif";
    ctx.fillText(PROGRAMMES[i]!, c * CW + CW / 2, done ? CH / 2 - 5 : CH / 2);
    if (done) ctx.fillText("● à l’heure", c * CW + CW / 2, CH / 2 + 8);
  });
  // The live set: red floor, spotlights, only the platforms are safe.
  ctx.fillStyle = "#5b1530";
  ctx.fillRect(0, CH, W, CH * 5);
  for (let i = 0; i < 4; i++) {
    const cx = 60 + i * 105 + Math.sin(now / 900 + i * 2) * 30;
    const glow = ctx.createRadialGradient(cx, CH * 3.5, 4, cx, CH * 3.5, 80);
    glow.addColorStop(0, "rgba(255,230,180,0.22)");
    glow.addColorStop(1, "rgba(255,230,180,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, CH, W, CH * 5);
  }
  // The two quiet corridors, and the lanes' marks.
  for (const row of [6, 12]) {
    ctx.fillStyle = "#4b4b6a";
    ctx.fillRect(0, row * CH, W, CH);
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.font = "700 12px sans-serif";
    ctx.fillText(row === 6 ? "RÉGIE — on souffle" : "LOGES — départ", W / 2, row * CH + CH / 2);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.setLineDash([10, 12]);
  ctx.lineWidth = 2;
  for (let row = 8; row <= 11; row++) {
    ctx.beginPath();
    ctx.moveTo(0, row * CH);
    ctx.lineTo(W, row * CH);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const lane of LANES) for (const x of onLane(lane, s.phase)) thing(ctx, lane.look, x * CW, lane.row * CH + CH / 2, lane.len * CW, lane.look === "praticable" ? 1 : Math.sign(lane.speed));
  runner(ctx, s.x * CW + CW / 2, s.row * CH + CH / 2);
  if (flash && now < flash.until) {
    box(ctx, 40, 6 * CH + 3, W - 80, CH - 6, 8, "#101018");
    ctx.fillStyle = "#ffe27a";
    ctx.font = "700 17px sans-serif";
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
      const r = hop(show.current, dir);
      show.current = r.show;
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
      if (ctx) draw(ctx, s, now, flash.current);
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
        <PauseCurtain paused={paused} onResume={resume} />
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
      <PadRow left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />}>
        <DPad onDir={press} />
      </PadRow>
    </div>
  );
}
