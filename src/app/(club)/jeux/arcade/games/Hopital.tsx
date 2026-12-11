"use client";

import { useEffect, useRef, useState } from "react";
import { COFFEE_SECONDS, CORRIDOR, H, ROOMS, ROOM_H, STATION_Y, STOCK, STRIKES, W, go, hourOf, itemFor, newWard, step, stockX, type Call, type Need, type Stock, type Ward } from "@/modules/arcade/domain/hopital";
import { Banner, Curtain, HiLine, PadRow, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";

const DENSITY = 2;
const COLOR = "#63d3c6";
const INK = "#1f4f4a";
const NAMES: Record<Stock, string> = { medicament: "Cachets", perfusion: "Perf", eau: "Eau", pansement: "Pansement", cafe: "Café" };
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

/** One thing to fetch or to do, drawn around (x, y), about 22 px wide. */
function icon(ctx: Ctx, kind: Need | Stock, x: number, y: number) {
  if (kind === "medicament") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.7);
    box(ctx, -11, -6, 22, 12, 6, "#fff");
    box(ctx, -11, -6, 13, 12, 6, "#ef6f82");
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-11, -6, 22, 12, 6);
    ctx.stroke();
    ctx.restore();
  } else if (kind === "perfusion") {
    box(ctx, x - 7, y - 11, 14, 17, 4, "#bfe6ff");
    box(ctx, x - 5, y - 4, 10, 8, 2, "#5aa9e6");
    ctx.fillStyle = INK;
    ctx.fillRect(x - 1, y + 6, 2, 6);
    ctx.fillRect(x - 3, y - 13, 6, 3);
  } else if (kind === "eau") {
    ctx.fillStyle = "#5aa9e6";
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 10);
    ctx.lineTo(x + 8, y - 10);
    ctx.lineTo(x + 6, y + 10);
    ctx.lineTo(x - 6, y + 10);
    ctx.fill();
    box(ctx, x - 6, y - 8, 4, 12, 2, "#cfeaff");
  } else if (kind === "pansement") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.6);
    box(ctx, -12, -5, 24, 10, 5, "#e8b07a");
    box(ctx, -5, -5, 10, 10, 1, "#f6d6b0");
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) disc(ctx, dx, dy, 0.9, "#a8703c");
    ctx.restore();
  } else if (kind === "cafe") {
    box(ctx, x - 8, y - 5, 14, 14, 3, "#6b4a35");
    ctx.strokeStyle = "#6b4a35";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x + 7, y + 1, 4, -1.4, 1.4);
    ctx.moveTo(x - 4, y - 8);
    ctx.quadraticCurveTo(x - 1, y - 11, x - 4, y - 14);
    ctx.moveTo(x + 2, y - 8);
    ctx.quadraticCurveTo(x + 5, y - 11, x + 2, y - 14);
    ctx.stroke();
  } else if (kind === "tension") {
    // A heart and its beat.
    ctx.fillStyle = "#ef6f82";
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.bezierCurveTo(x - 18, y - 3, x - 7, y - 15, x, y - 5);
    ctx.bezierCurveTo(x + 7, y - 15, x + 18, y - 3, x, y + 10);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x - 3, y);
    ctx.lineTo(x - 1, y - 5);
    ctx.lineTo(x + 2, y + 4);
    ctx.lineTo(x + 4, y);
    ctx.lineTo(x + 8, y);
    ctx.stroke();
  } else {
    box(ctx, x - 12, y - 7, 24, 14, 6, "#b69ae0");
    box(ctx, x - 8, y - 4, 16, 3, 2, "#e0d2f4");
  }
}

function person(ctx: Ctx, x: number, y: number, coat: string, hair: string, skin = "#f0c39a") {
  disc(ctx, x, y + 9, 13, coat);
  disc(ctx, x, y - 5, 9, skin);
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(x, y - 6, 9.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1d1614";
  ctx.fillRect(x - 4, y - 5, 2, 2.5);
  ctx.fillRect(x + 2, y - 5, 2, 2.5);
}

function room(ctx: Ctx, i: number, call: Call | undefined, w: Ward, now: number) {
  const r = ROOMS[i]!;
  box(ctx, r.x + 4, r.y, r.w - 8, ROOM_H - 6, 10, call?.urgent ? "#ffe3e3" : "#f4fbfa");
  ctx.strokeStyle = "#8fc4be";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(r.x + 4, r.y, r.w - 8, ROOM_H - 6, 10);
  ctx.stroke();
  // The door, on the corridor side.
  ctx.fillStyle = "#cfe6e3";
  ctx.fillRect(r.left ? r.x + r.w - 7 : r.x + 1, r.y + 44, 6, 40);
  // The bed and who is in it.
  const bx = r.left ? r.x + 16 : r.x + r.w - 76;
  box(ctx, bx, r.y + 34, 60, 76, 8, "#9fb8c8");
  box(ctx, bx + 4, r.y + 38, 52, 68, 6, "#fff");
  box(ctx, bx + 12, r.y + 42, 36, 16, 7, "#e6eef4");
  person(ctx, bx + 30, r.y + 57, i % 3 === 0 ? "#b69ae0" : i % 3 === 1 ? "#f2a65a" : "#8cc474", ["#7a5236", "#c9c4bd", "#2c2420", "#d6ac63"][i % 4]!);
  box(ctx, bx + 4, r.y + 72, 52, 34, 5, "#bfe2ee");
  // Room number, and the call light above the door.
  ctx.fillStyle = "#6a9a94";
  ctx.font = "700 12px sans-serif";
  ctx.textAlign = r.left ? "left" : "right";
  ctx.fillText(String(101 + i), r.left ? r.x + 14 : r.x + r.w - 14, r.y + 18);
  const lx = r.left ? r.x + r.w - 20 : r.x + 20;
  const blink = call && Math.floor(now / (call.left < 5 ? 130 : 320)) % 2 === 0;
  if (call && blink) {
    ctx.shadowColor = call.urgent ? "#ff3b4a" : "#ffb020";
    ctx.shadowBlur = 18;
  }
  disc(ctx, lx, r.y + 18, 8, call ? (blink ? (call.urgent ? "#ff3b4a" : "#ffb020") : "#d9a05a") : "#c5d8d5");
  ctx.shadowBlur = 0;
  if (!call) return;
  // What they ring for, in a bubble, with the patience left under it.
  const cx = r.left ? r.x + 124 : r.x + r.w - 124;
  const cy = r.y + 38;
  const item = itemFor(call.need);
  const have = item === null || w.bag.includes(item);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.45, 1.45);
  box(ctx, -22, -20, 44, 40, 12, "#fff");
  ctx.strokeStyle = have ? "#3c9d6a" : "#c9825a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-22, -20, 44, 40, 12);
  ctx.stroke();
  icon(ctx, call.need, 0, 0);
  const k = call.left / call.patience;
  box(ctx, -22, 24, 44, 7, 3, "#d5e3e1");
  box(ctx, -22, 24, 44 * k, 7, 3, k > 0.5 ? "#3c9d6a" : k > 0.25 ? "#e8a23c" : "#e0443c");
  ctx.restore();
}

function draw(ctx: Ctx, w: Ward, now: number) {
  ctx.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
  ctx.fillStyle = "#d8ebe8";
  ctx.fillRect(0, 0, W, H);
  // The corridor and its tiles.
  ctx.fillStyle = "#e9f4f2";
  ctx.fillRect(190, 0, 100, STATION_Y);
  ctx.strokeStyle = "#cfe3e0";
  ctx.lineWidth = 1;
  for (let y = 0; y < STATION_Y; y += 32) {
    ctx.beginPath();
    ctx.moveTo(190, y);
    ctx.lineTo(290, y);
    ctx.stroke();
  }
  const byRoom = new Map(w.calls.map((c) => [c.room, c]));
  for (let i = 0; i < ROOMS.length; i++) room(ctx, i, byRoom.get(i), w, now);
  // The care station.
  box(ctx, 4, STATION_Y + 30, W - 8, H - STATION_Y - 34, 12, "#2f8f86");
  for (const s of STOCK) {
    const x = stockX(s);
    const wanted = w.calls.some((c) => itemFor(c.need) === s) && !w.bag.includes(s as never);
    const resting = s === "cafe" && w.coffeeRest > 0;
    ctx.globalAlpha = resting ? 0.4 : 1;
    box(ctx, x - 42, STATION_Y + 38, 84, 82, 10, wanted ? "#fff7e0" : "#f4fbfa");
    ctx.save();
    ctx.translate(x, STATION_Y + 70);
    ctx.scale(1.4, 1.4);
    icon(ctx, s, 0, 0);
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = "700 15px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(NAMES[s], x, STATION_Y + 108);
    ctx.globalAlpha = 1;
  }
  if (w.visitor) {
    person(ctx, CORRIDOR, w.visitor.y, "#d9843b", "#4a342a");
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💬", CORRIDOR + 18, w.visitor.y - 14);
  }
  // The nurse, with what is in the pockets floating above.
  const { x, y } = w.nurse;
  const bob = w.path.length ? Math.sin(now / 60) * 2 : 0;
  if (w.coffee > 0) {
    ctx.strokeStyle = "#e8a23c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 4, 33, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * w.coffee) / COFFEE_SECONDS);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1.5, 1.5);
  person(ctx, 0, 0, "#2f8f86", "#3a2b24", "#dcaa86");
  box(ctx, -7, -19, 14, 7, 2, "#fff");
  ctx.restore();
  // The care going on, as a circle closing around whoever gives it.
  const care = w.target?.type === "room" && !w.path.length ? byRoom.get(w.target.room) : undefined;
  if (care && care.done > 0) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#1f4f4a";
    ctx.beginPath();
    ctx.arc(x, y + 4, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, care.done));
    ctx.stroke();
  }
  // What is in the pockets: overhead on the way, to the side at a bedside so the bubble stays in sight.
  const aside = Math.abs(x - CORRIDOR) > 60 && y < STATION_Y;
  w.bag.forEach((item, i) => {
    const ix = aside ? x + (x < CORRIDOR ? 1 : -1) * (42 + i * 36) : x - (w.bag.length - 1) * 18 + i * 36;
    const iy = aside ? y + 4 : y - 47 + bob;
    disc(ctx, ix, iy, 17, "#fff");
    ctx.save();
    ctx.translate(ix, iy);
    ctx.scale(1.15, 1.15);
    icon(ctx, item, 0, 0);
    ctx.restore();
  });
}

const hudOf = (w: Ward) => ({ score: w.score, strikes: w.strikes, cares: w.cares, hour: hourOf(w.t), over: w.over });

export function Hopital({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ward = useRef<Ward>(newWard());
  const holding = useRef<number | null>(null);
  const startedRef = useRef(false);
  const shown = useRef(hudOf(newWard()));
  const [hud, setHud] = useState(() => hudOf(newWard()));
  const [started, setStarted] = useState(false);
  const { result, submit, reset } = useScore("hopital");
  useGameLock(started && !hud.over);
  const { paused, pausedRef, seconds, toggle, resume } = usePause(started && !hud.over);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (startedRef.current && !pausedRef.current) {
        const r = step(ward.current, dt, holding.current, Math.random);
        ward.current = r.ward;
        for (const e of r.events) if (e.type === "unhappy") navigator.vibrate?.(120);
      }
      const w = ward.current;
      const next = hudOf(w);
      const prev = shown.current;
      if (next.score !== prev.score || next.strikes !== prev.strikes || next.hour !== prev.hour || next.over !== prev.over) {
        if (next.over && !prev.over && next.score > 0) void submit(next.score, { seconds: Math.min(36_000, seconds()) });
        shown.current = next;
        setHud(next);
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, w, now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [submit, pausedRef, seconds]);

  function press(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!startedRef.current || pausedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    if (y >= STATION_Y) {
      const stock = STOCK[Math.max(0, Math.min(STOCK.length - 1, Math.floor(x / 96)))]!;
      ward.current = go(ward.current, { type: "stock", stock });
      return;
    }
    if (x > 200 && x < 280) return;
    const i = ROOMS.findIndex((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + ROOM_H);
    if (i < 0) return;
    // A finger that slips a little still holds the same room.
    e.currentTarget.setPointerCapture(e.pointerId);
    holding.current = i;
    ward.current = go(ward.current, { type: "room", room: i });
  }
  const release = () => (holding.current = null);

  function begin() {
    startedRef.current = true;
    setStarted(true);
  }
  function again() {
    ward.current = newWard();
    holding.current = null;
    shown.current = hudOf(ward.current);
    setHud(shown.current);
    resume();
    reset();
    begin();
  }

  return (
    <div className="select-none">
      <div className="flex items-center justify-between gap-2 bg-black px-4 py-1 text-2xl uppercase tracking-widest" style={{ color: COLOR }}>
        <span className="whitespace-nowrap tabular-nums">
          <span className="text-[#e8e8f4]" data-testid="hopital-score">{hud.score}</span> pts
        </span>
        <span className="whitespace-nowrap text-xl tabular-nums">{hud.hour}</span>
        <span className="whitespace-nowrap" role="img" aria-label={`${STRIKES - hud.strikes} patiences sur ${STRIKES}`}>
          {"♥".repeat(STRIKES - hud.strikes)}
          <span className="text-[#3a3a5c]">{"♥".repeat(hud.strikes)}</span>
        </span>
      </div>
      <p className="bg-black px-4 text-center text-xl">
        <HiLine best={best} score={hud.score} />
      </p>
      <div className="relative">
        <canvas
          ref={canvas}
          width={W * DENSITY}
          height={H * DENSITY}
          className="block w-full"
          style={{ touchAction: "none", aspectRatio: `${W} / ${H}` }}
          aria-label="Le service"
          onPointerDown={press}
          onPointerUp={release}
          onPointerCancel={release}
          onContextMenu={(e) => e.preventDefault()}
        />
        <PauseCurtain paused={paused} onResume={resume} onRestart={again} />
        {!started && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/75 p-5 text-center">
            <p className="text-4xl uppercase tracking-widest" style={{ color: COLOR }}>
              Prise de poste
            </p>
            <p className="max-w-80 text-xl text-[#e8e8f4]">
              Un voyant clignote ? Prends ce qu’il faut en bas, puis <strong>garde le doigt posé</strong> sur la chambre jusqu’à la fin du soin.
            </p>
            <button type="button" onClick={begin} className="min-h-12 rounded-md border-2 px-6 text-2xl uppercase tracking-widest" style={{ borderColor: COLOR, color: COLOR }}>
              Commencer la journée
            </button>
          </div>
        )}
        {hud.over && (
          <Curtain title="Relève !" lines={[`${hud.score} points`, `${hud.cares} soins, jusqu’à ${hud.hour}`]} onAgain={again}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>
      <PadRow left={<PauseButton show={started && !hud.over} paused={paused} onToggle={toggle} />} />
    </div>
  );
}
