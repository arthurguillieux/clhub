"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { isWon, levelCount, makeSouris, positionsOf, slideRange, type Positions, type Size } from "@/modules/salon/domain/souris";
import { LevelBar } from "../LevelBar";
import { P, SERIF, WOOLS } from "../palette";
import { StartOver } from "../StartOver";
import { useLevels } from "../useLevels";

/** Each board has its own progress on this device. */
const KEYS: Record<Size, string> = { small: "salon-souris-v1", hard: "salon-souris-difficile-v1" };
const SIZES: { size: Size; name: string; href: string }[] = [
  { size: "small", name: "Petite grille", href: "/jeux/salon/souris" },
  { size: "hard", name: "Difficile", href: "/jeux/salon/souris?grille=difficile" },
];

function MouseArt() {
  return (
    <svg viewBox="0 0 200 100" className="h-full w-full overflow-visible" aria-hidden="true" style={{ filter: "drop-shadow(0 3px 0 rgba(120,90,60,.25))" }}>
      <path d="M40 60 C10 60 6 90 28 88" fill="none" stroke="#e7b9b2" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="92" cy="58" rx="56" ry="34" fill="#e6e0d6" stroke="#b7ae9f" strokeWidth="4" />
      <circle cx="150" cy="40" r="20" fill="#e6e0d6" stroke="#b7ae9f" strokeWidth="4" />
      <circle cx="140" cy="24" r="14" fill="#f2c9c4" stroke="#b7ae9f" strokeWidth="4" />
      <circle cx="162" cy="22" r="14" fill="#f2c9c4" stroke="#b7ae9f" strokeWidth="4" />
      <ellipse cx="150" cy="44" rx="22" ry="18" fill="#e6e0d6" />
      <circle cx="158" cy="38" r="3.6" fill="#4a4a40" />
      <circle cx="178" cy="50" r="5" fill="#e7a29b" />
      <path d="M170 56 L194 50 M170 60 L194 62 M170 64 L190 72" stroke="#b7ae9f" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** One level: the board, the blocks to slide and the door. Re-mounted (key) whenever the level changes. */
function Board({ size, level, onSolved, onNext, hasNext }: { size: Size; level: number; onSolved: () => void; onNext: () => void; hasNext: boolean }) {
  const { n, blocks } = useMemo(() => makeSouris(level, size), [level, size]);
  const pct = (v: number) => `${(v * 100) / n}%`;
  const [pos, setPos] = useState<Positions>(() => positionsOf(blocks));
  const [live, setLive] = useState<{ i: number; p: number } | null>(null);
  const [won, setWon] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; lo: number; hi: number; start: number; from: number; cell: number } | null>(null);

  function commit(i: number, p: number) {
    if (p === pos[i]) return;
    const next = pos.slice();
    next[i] = p;
    setPos(next);
    if (isWon(n, next)) {
      setWon(true);
      onSolved();
    }
  }
  function down(e: PointerEvent<HTMLDivElement>, i: number) {
    if (won || !board.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [lo, hi] = slideRange(n, blocks, pos, i);
    const b = blocks[i]!;
    drag.current = { i, lo, hi, start: pos[i]!, from: b.h ? e.clientX : e.clientY, cell: board.current.clientWidth / n };
  }
  function move(e: PointerEvent<HTMLDivElement>, i: number) {
    const d = drag.current;
    if (!d || d.i !== i) return;
    const b = blocks[i]!;
    const delta = ((b.h ? e.clientX : e.clientY) - d.from) / d.cell;
    setLive({ i, p: Math.max(d.lo, Math.min(d.hi, d.start + delta)) });
  }
  function up(i: number) {
    const d = drag.current;
    drag.current = null;
    if (!d || d.i !== i) return;
    const p = Math.round(live?.i === i ? live.p : d.start);
    setLive(null);
    commit(i, p);
  }
  function key(e: KeyboardEvent<HTMLDivElement>, i: number) {
    if (won) return;
    const b = blocks[i]!;
    const back = b.h ? "ArrowLeft" : "ArrowUp";
    const fwd = b.h ? "ArrowRight" : "ArrowDown";
    if (e.key !== back && e.key !== fwd) return;
    e.preventDefault();
    const [lo, hi] = slideRange(n, blocks, pos, i);
    commit(i, Math.max(lo, Math.min(hi, pos[i]! + (e.key === fwd ? 1 : -1))));
  }
  const restart = () => {
    setPos(positionsOf(blocks));
    setLive(null);
    setWon(false);
  };

  const btn = "min-h-11 rounded-full border-[1.5px] px-4 text-sm font-bold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <>
      <div className="mt-3 rounded-[1.4rem] py-3.5 pl-3.5 pr-[38px]" style={{ background: P.wood, boxShadow: "inset 0 0 0 3px #c8a97f" }}>
        <div
          ref={board}
          className="relative aspect-square rounded-[14px]"
          style={{ background: "#fffaf0", touchAction: "none", backgroundImage: "linear-gradient(#efe4cb 1px, transparent 1px), linear-gradient(90deg, #efe4cb 1px, transparent 1px)", backgroundSize: `${100 / n}% ${100 / n}%` }}
        >
          {/* The door: a gap in the wooden edge, with a pale frame and the cheese behind it. */}
          <div aria-hidden className="pointer-events-none absolute z-[1]" style={{ left: "100%", top: pct(blocks[0]!.r), height: pct(1), width: 38 }}>
            <span className="absolute left-0.5 -top-3 whitespace-nowrap text-[8px] font-extrabold uppercase" style={{ color: "#fff6df" }}>
              Sortie
            </span>
            <span className="absolute grid place-items-center text-xl" style={{ inset: "0 -2px 0 0", background: "radial-gradient(circle at 20% 50%, #ffe9a8, #c58f55 70%)", border: "4px solid #f4e6c9", borderLeft: "none", borderRadius: "0 40px 40px 0", boxShadow: "0 0 14px 2px rgba(255,214,120,.6), inset 0 0 8px rgba(91,74,58,.5)" }}>
              🧀
              <i className="absolute right-1.5 top-1/2 -mt-0.5 h-[5px] w-[5px] rounded-full" style={{ background: "#b98a4e", boxShadow: "0 0 0 1.5px #f4e6c9" }} />
            </span>
          </div>
          {blocks.map((b, i) => {
            const isMouse = i === 0;
            const p = live?.i === i ? live.p : pos[i]!;
            const wool = WOOLS[(i - 1 + 6) % 6]!;
            const leaving = isMouse && won;
            const left = b.h ? (leaving ? n + 0.9 : p) : b.c;
            const top = b.h ? b.r : p;
            return (
              <div
                key={i}
                role="slider"
                tabIndex={won ? -1 : 0}
                aria-label={isMouse ? "La souris" : `Pelote ${b.h ? "horizontale" : "verticale"} de ${b.len} cases`}
                aria-orientation={b.h ? "horizontal" : "vertical"}
                aria-valuemin={0}
                aria-valuemax={n - b.len}
                aria-valuenow={Math.round(p)}
                onPointerDown={(e) => down(e, i)}
                onPointerMove={(e) => move(e, i)}
                onPointerUp={() => up(i)}
                onPointerCancel={() => up(i)}
                onKeyDown={(e) => key(e, i)}
                className={`absolute grid select-none place-items-center ${n > 6 ? "text-sm" : "text-lg"} font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 ${isMouse ? "" : "rounded-[14px] border-[3px]"}`}
                style={{
                  left: pct(left),
                  top: pct(top),
                  width: pct(b.h ? b.len : 1),
                  height: pct(b.h ? 1 : b.len),
                  zIndex: live?.i === i || leaving ? 3 : undefined,
                  cursor: won ? "default" : "grab",
                  touchAction: "none",
                  outlineColor: P.sageD,
                  opacity: leaving ? 0 : 1,
                  transition: live?.i === i ? "none" : leaving ? "left .7s ease-in, opacity .3s .45s" : "left .12s, top .12s",
                  ...(isMouse
                    ? {}
                    : {
                        background: `repeating-linear-gradient(135deg, rgba(255,255,255,.28) 0 3px, transparent 3px 9px), ${wool.body}`,
                        borderColor: wool.deep,
                        color: wool.deep,
                        boxShadow: "inset 0 0 0 3px rgba(255,255,255,.35), 0 3px 0 rgba(120,90,60,.25)",
                      }),
                }}
              >
                {isMouse ? <MouseArt /> : <span aria-hidden style={{ letterSpacing: ".35em", opacity: 0.7, transform: b.h ? undefined : "rotate(90deg)" }}>‹ ›</span>}
              </div>
            );
          })}
        </div>
      </div>
      <p role="status" className={`mt-3 min-h-7 text-center text-lg ${SERIF}`} style={{ color: P.sageInk }}>
        {won ? "La souris est passée par la porte 🧀" : ""}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <StartOver
          question="Recommencer ce niveau depuis le début ? Les pelotes reprendront leur place."
          className={btn}
          style={{ background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD }}
          loses={!won && String(pos) !== String(positionsOf(blocks))}
          onRestart={restart}
        />
        {won && hasNext && (
          <button type="button" className={btn} style={{ background: P.peach, borderColor: P.peachD, color: P.sageInk, outlineColor: P.sageD }} onClick={onNext}>
            Niveau suivant
          </button>
        )}
      </div>
    </>
  );
}

export function Souris({ size }: { size: Size }) {
  const { levels, go, finish } = useLevels(KEYS[size]);
  const last = levelCount(size);
  return (
    <div>
      <h1 className={`text-3xl leading-tight ${SERIF}`} style={{ color: P.sageInk }}>
        La souris
      </h1>
      <p className="mt-1 mb-3 text-sm" style={{ color: P.muted }}>
        Fais glisser les pelotes de laine pour dégager le chemin : la souris doit franchir la porte, à droite. Chaque pelote ne coulisse que dans son sens.
        {size === "hard" && " Ici la grille est plus grande, les pelotes plus longues, et la porte change de place."}
      </p>
      <nav aria-label="La grille" className="mb-3 flex justify-center gap-2">
        {SIZES.map((s) => (
          <Link
            key={s.size}
            href={s.href}
            aria-current={s.size === size ? "page" : undefined}
            className="grid min-h-11 place-items-center rounded-full border-[1.5px] px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: s.size === size ? P.peach : P.paper, borderColor: s.size === size ? P.peachD : "#e0d6bf", color: P.sageInk, outlineColor: P.sageD }}
          >
            {s.name}
          </Link>
        ))}
      </nav>
      <LevelBar level={Math.min(levels.cur, last)} best={levels.best} last={last} onGo={go} />
      <Board key={`${size}-${levels.cur}`} size={size} level={levels.cur} hasNext={levels.cur < last} onSolved={() => finish(levels.cur)} onNext={() => go(levels.cur + 1)} />
    </div>
  );
}
