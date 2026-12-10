"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FILM, H, MOMENTS_OF_DAY, RINGS, ROWS, SPOTS, W, albumOf, leftOf, momentOf, newWedding, reload, shoot, step, upOf, type Actor, type Event, type Kind, type Row, type Shot, type Wedding } from "@/modules/arcade/domain/shoot";
import type { ScoreResult } from "../scoreQueue";
import { PauseCurtain, useGameLock, usePause, useScore } from "../useScore";
import { LAYERS, SPRITE, dataUrl, portrait, sprite } from "./shootArt";

const DENSITY = 2;
const SERIF = "'Palatino Linotype', 'Book Antiqua', Palatino, 'Iowan Old Style', Georgia, serif";
const SCRIPT = "var(--shoot-font), Gabriola, 'Palatino Linotype', Georgia, serif";
/** The canvas can't read a CSS variable: the font's real name is looked up once on screen. */
let canvasScript = "Gabriola, Georgia, serif";
const INK = "#2f3d2b";
const GOLD = "#b98a3e";
const SAGE = "#5f7f50";
const KINDS: Kind[] = ["mariee", "marie", "temoin", "tante", "oncle", "enfant", "couple", "serveur"];
const nf = new Intl.NumberFormat("fr-FR");
/** The light of each moment of the day, laid over the garden. */
const LIGHT = [null, "rgba(255,196,140,0.10)", "rgba(190,214,240,0.10)", "rgba(255,150,50,0.22)"];

const CAPTIONS: Record<Kind, string> = { mariee: "La mariée", marie: "Le marié", temoin: "La témoin", tante: "Le grand chapeau", oncle: "L’oncle à lunettes", enfant: "Le cortège d’enfants", couple: "Les mariés", serveur: "Un serveur… raté !" };
const captionOf = (s: Shot) => (s.grade === "waiter" ? CAPTIONS.serveur : s.grade === "blur" ? "Floue, mais on la garde" : s.grade === "perfect" ? `${CAPTIONS[s.kind]} ♥` : CAPTIONS[s.kind]);

interface Pictures {
  layers: Record<keyof typeof LAYERS, HTMLImageElement>;
  people: Record<Kind, HTMLImageElement>;
}
interface Effects {
  flash: number;
  words: { x: number; y: number; text: string; color: string; t: number }[];
  prints: { x: number; y: number; kind: Kind; t: number }[];
}

function load(markup: string) {
  const img = new Image();
  img.src = dataUrl(markup);
  return img;
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

const originOf = (a: Actor) => {
  const s = SPOTS[a.spot]!;
  const { top, scale } = ROWS[s.row];
  const hide = (a.kind === "serveur" ? 172 : 104) * scale;
  const up = upOf(a);
  return { x: s.x, y: top + 12 * scale + (1 - up * (2 - up)) * hide, top, scale };
};

function draw(ctx: CanvasRenderingContext2D, w: Wedding, pics: Pictures, fx: Effects, aim: { x: number; y: number } | null) {
  ctx.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
  const full = (img: HTMLImageElement) => ready(img) && ctx.drawImage(img, 0, 0, W, H);
  const people = (row: Row) => {
    for (const a of w.actors) {
      if (SPOTS[a.spot]!.row !== row) continue;
      const o = originOf(a);
      const img = pics.people[a.kind];
      if (!ready(img)) continue;
      ctx.save();
      // Nobody shows below their hedge's top: that is what « popping out from behind » means.
      ctx.beginPath();
      ctx.rect(0, 0, W, o.top + 7);
      ctx.clip();
      ctx.drawImage(img, o.x + SPRITE.x * o.scale, o.y + SPRITE.y * o.scale, SPRITE.w * o.scale, SPRITE.h * o.scale);
      ctx.restore();
    }
  };
  ctx.fillStyle = "#9cba76";
  ctx.fillRect(0, 0, W, H);
  full(pics.layers.back);
  people("far");
  full(pics.layers.farHedges);
  people("mid");
  full(pics.layers.midHedges);
  people("near");
  full(pics.layers.nearHedges);
  full(pics.layers.garland);
  const light = LIGHT[momentOf(w.t)];
  if (light) {
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
  }

  // The clock around each face: it empties, and the points with it. Waiters have one too: look before shooting.
  for (const a of w.actors) {
    if (a.shot || upOf(a) < 0.45) continue;
    const left = leftOf(a);
    if (left <= 0) continue;
    const o = originOf(a);
    const r = (a.kind === "couple" ? 46 : 24) * o.scale + 3;
    const color = left > 0.65 ? "#ffd166" : left > 0.3 ? "#fff" : "#ff9d8c";
    ctx.lineCap = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.shadowColor = left > 0.65 ? "#ffd166" : "rgba(0,0,0,0.35)";
    ctx.shadowBlur = left > 0.65 ? 9 : 4;
    ctx.beginPath();
    ctx.arc(o.x, o.y - 64 * o.scale, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // The picture just taken, drifting down as a little print.
  for (const p of fx.prints) {
    const img = pics.people[p.kind];
    const k = Math.min(1, p.t / 0.9);
    ctx.save();
    ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
    ctx.translate(p.x, p.y + 20 + k * 50);
    ctx.rotate(0.14);
    ctx.shadowColor = "rgba(40,30,20,0.3)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(-32, -36, 64, 76);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#cfe2e6";
    ctx.fillRect(-27, -31, 54, 54);
    ctx.beginPath();
    ctx.rect(-27, -31, 54, 54);
    ctx.clip();
    if (ready(img)) ctx.drawImage(img, SPRITE.x * 0.52, 26 + SPRITE.y * 0.52, SPRITE.w * 0.52, SPRITE.h * 0.52);
    ctx.restore();
  }

  ctx.textAlign = "center";
  for (const wd of fx.words) {
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, wd.t - 0.6) / 0.4);
    ctx.font = `26px ${canvasScript}`;
    ctx.lineJoin = "round";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(60,40,20,0.85)";
    const x = Math.max(80, Math.min(W - 80, wd.x));
    ctx.strokeText(wd.text, x, wd.y - wd.t * 26);
    ctx.fillStyle = wd.color;
    ctx.fillText(wd.text, x, wd.y - wd.t * 26);
  }
  ctx.globalAlpha = 1;

  // The viewfinder.
  if (aim && !w.over) {
    const vw = 108;
    const vh = 84;
    const x0 = aim.x - vw / 2;
    const y0 = aim.y - vh / 2;
    const k = 15;
    ctx.shadowColor = "rgba(30,20,10,0.55)";
    ctx.shadowBlur = 5;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const [px, py, dx, dy] of [[x0, y0, 1, 1], [x0 + vw, y0, -1, 1], [x0 + vw, y0 + vh, -1, -1], [x0, y0 + vh, 1, -1]] as const) {
      ctx.moveTo(px, py + dy * k);
      ctx.lineTo(px, py);
      ctx.lineTo(px + dx * k, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#9be29b";
    ctx.lineWidth = 2;
    ctx.strokeRect(aim.x - 8, aim.y - 6, 16, 12);
  }
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${fx.flash * 4})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function Ring({ on }: { on: boolean }) {
  const c = on ? "#c9a24e" : "#b9b2a4";
  return (
    <svg width="20" height="25" viewBox="-10 -13 20 25" aria-hidden style={{ opacity: on ? 1 : 0.45 }}>
      <circle cx="0" cy="3" r="7.5" fill="none" stroke={c} strokeWidth="3" />
      <path d="M-4 -7 L0 -12 L4 -7 L0 -3Z" fill={on ? "#e8f3f7" : "#d8d4cc"} stroke={c} />
    </svg>
  );
}

const hudOf = (w: Wedding) => ({ score: w.score, rings: w.rings, film: w.film, reloading: w.reloading > 0, moment: momentOf(w.t), over: w.over, album: w.album, photos: w.photos, perfects: w.perfects });

export function ShootEmUp({ best }: { best: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wedding = useRef<Wedding>(newWedding());
  const pics = useRef<Pictures | null>(null);
  const fx = useRef<Effects>({ flash: 0, words: [], prints: [] });
  const aim = useRef<{ x: number; y: number } | null>(null);
  const startedRef = useRef(false);
  const shown = useRef(hudOf(newWedding()));
  const [hud, setHud] = useState(() => hudOf(newWedding()));
  const [started, setStarted] = useState(false);
  const { result, submit, reset } = useScore("shoot");
  useGameLock(started && !hud.over);
  const { paused, pausedRef, toggle, resume, seconds } = usePause(started && !hud.over);

  const refresh = useCallback(() => {
    const next = hudOf(wedding.current);
    const prev = shown.current;
    if (next.score === prev.score && next.rings === prev.rings && next.film === prev.film && next.reloading === prev.reloading && next.moment === prev.moment && next.over === prev.over) return;
    if (next.over && !prev.over && next.score > 0) void submit(next.score, { level: next.moment + 1, seconds: Math.min(36_000, seconds()) });
    shown.current = next;
    setHud(next);
  }, [submit, seconds]);

  const note = useCallback((events: Event[]) => {
    const f = fx.current;
    const say = (x: number, y: number, text: string, color = "#fff") => f.words.push({ x, y, text, color, t: 0 });
    for (const e of events) {
      if (e.type === "empty") say(W / 2, H * 0.62, "Recharge la pellicule !", "#ffd166");
      else if (e.type === "missed") say(e.x, e.y, "Moment manqué…", "#ffd9d2");
      else if (e.type === "nothing") f.flash = 0.14;
      else {
        f.flash = 0.16;
        if (e.shot.grade === "waiter") say(e.x, e.y - 20, "Un serveur !", "#ff9d8c");
        else {
          f.prints.push({ x: Math.min(W - 60, e.x + 56), y: e.y, kind: e.shot.kind, t: 0 });
          const word = e.shot.grade === "perfect" ? "Éclair !" : e.shot.grade === "good" ? "Jolie !" : "De justesse…";
          say(e.x, e.y - 34, `${word} +${e.shot.points}`, e.shot.grade === "perfect" ? "#ffe29a" : "#fff");
          if (e.ringBack) say(W / 2, H * 0.4, "Une alliance retrouvée ♥", "#ffe29a");
        }
      }
    }
  }, []);

  useEffect(() => {
    pics.current = {
      layers: Object.fromEntries(Object.entries(LAYERS).map(([k, make]) => [k, load(make())])) as Pictures["layers"],
      people: Object.fromEntries(KINDS.map((k) => [k, load(sprite(k))])) as Pictures["people"],
    };
    const family = canvas.current && getComputedStyle(canvas.current).getPropertyValue("--shoot-font").trim();
    if (family) canvasScript = `${family}, Georgia, serif`;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) {
        if (startedRef.current) {
          const r = step(wedding.current, dt, Math.random);
          wedding.current = r.wedding;
          note(r.events);
          refresh();
        }
        const f = fx.current;
        f.flash = Math.max(0, f.flash - dt);
        for (const w of f.words) w.t += dt;
        for (const p of f.prints) p.t += dt;
        f.words = f.words.filter((w) => w.t < 1);
        f.prints = f.prints.filter((p) => p.t < 0.9);
      }
      const ctx = canvas.current?.getContext("2d");
      if (ctx && pics.current) draw(ctx, wedding.current, pics.current, fx.current, startedRef.current ? aim.current : null);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "r" || e.key === "R") && startedRef.current) {
        wedding.current = reload(wedding.current);
        refresh();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [note, refresh, pausedRef]);

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  function press(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!startedRef.current || pausedRef.current) return;
    aim.current = at(e);
    const r = shoot(wedding.current, aim.current.x, aim.current.y);
    wedding.current = r.wedding;
    note(r.events);
    refresh();
  }

  function begin() {
    startedRef.current = true;
    setStarted(true);
  }

  function again() {
    wedding.current = newWedding();
    fx.current = { flash: 0, words: [], prints: [] };
    aim.current = null;
    shown.current = hudOf(wedding.current);
    setHud(shown.current);
    resume();
    reset();
    begin();
  }

  return (
    <div className="select-none" style={{ fontFamily: SERIF, background: "#fbf6ec", color: INK }}>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-1.5" style={{ borderBottom: `1px solid ${GOLD}66` }}>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a7a5a]">Points</p>
          <p className="text-2xl font-bold leading-tight tabular-nums" data-testid="shoot-score">
            {nf.format(hud.score)}
          </p>
          <p className="text-[11px] text-[#8a7a5a]">{best === null ? "Pas encore de record" : hud.score > best ? "Record battu !" : `Record ${nf.format(best)}`}</p>
        </div>
        <div className="text-center">
          <p className="text-2xl leading-none text-[#8f6232] sm:text-3xl" style={{ fontFamily: SCRIPT }}>
            {MOMENTS_OF_DAY[hud.moment]}
          </p>
          <div className="mt-1 flex justify-center gap-2" aria-hidden>
            {MOMENTS_OF_DAY.map((m, i) => (
              <span key={m} className="h-1.5 w-1.5 rounded-full border" style={{ borderColor: GOLD, background: i <= hud.moment ? GOLD : "transparent" }} />
            ))}
          </div>
        </div>
        <div className="justify-self-end text-right">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a7a5a]">Moments</p>
          <div className="flex justify-end gap-0.5" role="img" aria-label={`${hud.rings} alliances sur ${RINGS}`}>
            {Array.from({ length: RINGS }, (_, i) => (
              <Ring key={i} on={i < hud.rings} />
            ))}
          </div>
        </div>
      </div>

      <div className="relative">
        <canvas
          ref={canvas}
          width={W * DENSITY}
          height={H * DENSITY}
          className="block w-full cursor-crosshair"
          style={{ touchAction: "none", aspectRatio: `${W} / ${H}` }}
          aria-label="Le jardin de la noce"
          onPointerDown={press}
          onPointerMove={(e) => {
            if (startedRef.current && !pausedRef.current) aim.current = at(e);
          }}
        />
        <PauseCurtain paused={paused} onResume={resume} />
        {!started && <TitleCard onPlay={begin} />}
        {hud.over && <Album shots={hud.album} score={hud.score} photos={hud.photos} perfects={hud.perfects} result={result} onAgain={again} />}
      </div>

      <div className="flex items-center gap-2 bg-[#2b2622] px-2 py-2">
        <button type="button" aria-label="Pause" onClick={toggle} disabled={!started || hud.over} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#e9dfcc]/50 text-[#e9dfcc] disabled:opacity-30">
          {paused ? "▶" : "❚❚"}
        </button>
        <div className="flex h-6 min-w-0 flex-1 items-stretch gap-px" aria-hidden>
          {Array.from({ length: FILM }, (_, i) => (
            <span key={i} className="flex-1 rounded-[1px]" style={{ background: i < FILM - hud.film ? "#4a423b" : "#e9b56b" }} />
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            wedding.current = reload(wedding.current);
            refresh();
          }}
          disabled={!started || hud.over}
          className={`min-h-11 shrink-0 rounded-full px-3 text-sm font-bold tabular-nums text-[#fbf6ec] disabled:opacity-40 ${hud.film === 0 && !hud.reloading ? "animate-pulse" : ""}`}
          style={{ background: hud.film === 0 ? "#b4553f" : SAGE }}
        >
          {hud.reloading ? "Rechargement…" : `${hud.film} vues · Recharger`}
        </button>
      </div>
    </div>
  );
}

function TitleCard({ onPlay }: { onPlay: () => void }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-[#fbf6ec]/25 p-4">
      <div className="w-full max-w-[400px] rounded-2xl bg-[#fbf6ec] p-2 shadow-xl">
        <div className="rounded-xl border px-3 py-5 text-center" style={{ borderColor: GOLD }}>
          <p aria-hidden className="text-3xl">
            📷
          </p>
          <p className="whitespace-nowrap text-[2.1rem] leading-tight sm:text-5xl" style={{ fontFamily: SCRIPT, color: INK }}>
            Shoot’Em Up !
          </p>
          <p className="mt-1 text-xs uppercase tracking-[0.25em]" style={{ color: GOLD }}>
            Un mariage au jardin
          </p>
          <p className="mt-3 italic">Les invités, toujours. Les serveurs, jamais.</p>
          <button type="button" onClick={onPlay} className="mt-4 min-h-12 rounded-full px-10 text-lg font-bold tracking-wide text-[#fbf6ec]" style={{ background: SAGE }}>
            Jouer
          </button>
          <dl className="mt-4 grid grid-cols-3 divide-x divide-[#b98a3e]/40">
            {[
              ["Vite !", "tôt, c’est triple"],
              [`${FILM} vues`, "puis on recharge"],
              [`${RINGS} alliances`, "une par moment gâché"],
            ].map(([a, b]) => (
              <div key={a} className="px-1">
                <dt className="text-sm font-bold">{a}</dt>
                <dd className="text-xs text-[#7c6c52]">{b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

function Album({ shots, score, photos, perfects, result, onAgain }: { shots: Shot[]; score: number; photos: number; perfects: number; result: ScoreResult | null; onAgain: () => void }) {
  const album = useMemo(() => albumOf(shots).map((s) => ({ s, src: dataUrl(portrait(s.kind)) })), [shots]);
  const line = !result ? null : !result.ok ? result.message : result.club ? "Record du club !" : result.weekLeader ? "N°1 de la semaine !" : result.personalBest ? "Nouveau record personnel !" : "Score enregistré";
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-between overflow-y-auto bg-[#efe7da] p-3 text-center">
      <div>
        <p className="text-4xl leading-tight sm:text-5xl" style={{ fontFamily: SCRIPT }}>
          L’album de la noce
        </p>
        <p className="text-xs uppercase tracking-[0.15em] text-[#8a7a5a]">
          {nf.format(score)} points · {photos} {photos > 1 ? "photos" : "photo"} · {perfects} {perfects > 1 ? "parfaites" : "parfaite"}
        </p>
        {line && <p className="mt-1 text-sm font-bold text-[#8f6232]">{line}</p>}
      </div>
      {album.length === 0 ? (
        <p className="italic text-[#7c6c52]">Pas une seule photo… Les mariés vont adorer.</p>
      ) : (
        <ul className="grid w-full max-w-[420px] grid-cols-3 gap-3 py-2">
          {album.map(({ s, src }, i) => (
            <li key={i} className="relative bg-[#fffdf8] p-1.5 pb-1 shadow-md" style={{ transform: `rotate(${[-4, 3, -2, 5, -5, 2][i]}deg)` }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a drawing made on the spot, nothing to optimise */}
              <img src={src} alt="" className="block aspect-[27/26] w-full" />
              {s.grade === "blur" && <span aria-hidden className="absolute inset-1.5 bottom-8 backdrop-blur-[2px]" />}
              {s.grade === "waiter" && (
                <span aria-hidden className="absolute inset-x-0 top-1/4 text-5xl leading-none text-[#c0503c]">
                  ✕
                </span>
              )}
              {s.grade === "perfect" && (
                <span aria-hidden className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[#e2b553] text-sm text-white">
                  ★
                </span>
              )}
              <p className="mt-1 min-h-7 text-[11px] leading-tight text-[#5a4a3a]">{captionOf(s)}</p>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-3">
        <button type="button" onClick={onAgain} className="min-h-11 rounded-full px-7 font-bold text-[#fbf6ec]" style={{ background: SAGE }}>
          Rejouer
        </button>
        <a href="#classements" className="grid min-h-11 place-items-center rounded-full border-2 px-6 font-bold" style={{ borderColor: SAGE, color: SAGE }}>
          Les records
        </a>
      </div>
    </div>
  );
}
