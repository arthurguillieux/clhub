"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { PIECES, STOPS } from "../engine/organ";
import { clock, getUp, sitDown, strike } from "./organStore";

/** The keyboard as on the instrument: two rows of the computer's, whatever is written on its keys. */
const CODES: Record<string, number> = {};
"KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma KeyL Period".split(" ").forEach((c, i) => (CODES[c] = i));
"KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP".split(" ").forEach((c, i) => (CODES[c] = 12 + i));
const isBlack = (n: number) => [1, 3, 6, 8, 10].includes(n % 12);
/** All of them but the last, which is softer still. */
const AT_FIRST = 0b01111;

/** At the organ of the library: its keyboard, its stops, and what it plays by itself. */
export function Organ({ aloud, onLeave }: { /** The others hear me. */ aloud: boolean; onLeave: () => void }) {
  const [small] = useState(() => matchMedia("(max-width: 699px)").matches);
  const [low, setLow] = useState(() => (matchMedia("(pointer: coarse)").matches ? 60 : 48));
  const [stops, setStops] = useState(AT_FIRST);
  const [piece, setPiece] = useState<number | null>(null);
  const keys = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** What each finger holds; and each key of the computer, even once the keyboard has moved under it. */
  const fingers = useRef(new Map<number | string, number>());

  const press = (n: number, on: boolean, at?: number) => {
    strike(n, on, stops, at);
    const key = keys.current?.querySelector<HTMLElement>(`[data-n="${n}"]`);
    if (key) key.dataset.on = on ? "1" : "";
  };
  const hold = (who: number | string, n: number | null) => {
    const was = fingers.current.get(who);
    if (was === n || (was === undefined && n === null)) return;
    if (was !== undefined) press(was, false);
    if (n === null) return void fingers.current.delete(who);
    fingers.current.set(who, n);
    press(n, true);
  };
  const stopPiece = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (piece !== null) for (const n of new Set(PIECES[piece]![2].map((q) => q[2]))) press(n, false);
    setPiece(null);
  };
  const latest = useEffectEvent((n: number, on: boolean) => press(n, on));
  const play = (i: number) => {
    stopPiece();
    if (piece === i) return;
    setPiece(i);
    let end = 0;
    const from = clock() + 250;
    for (const [t, d, n] of PIECES[i]![2]) {
      timers.current.push(setTimeout(() => press(n, true, from + t * 1000), 250 + t * 1000), setTimeout(() => press(n, false, from + (t + d) * 1000), 250 + (t + d) * 1000));
      end = Math.max(end, t + d);
    }
    timers.current.push(setTimeout(() => setPiece(null), end * 1000 + 400));
  };

  const begin = useEffectEvent(() => sitDown(aloud));
  useEffect(() => {
    begin();
    const waiting = timers;
    return () => {
      waiting.current.forEach(clearTimeout);
      getUp();
    };
  }, []);
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    if (e.type === "keydown" && e.key === "Escape") {
      e.stopPropagation();
      return onLeave();
    }
    const i = CODES[e.code];
    if (i === undefined) return;
    // Here, a letter is a note: not a step, nor a word.
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) hold(e.code, e.type === "keydown" ? low + i : null);
  });
  const letGo = useEffectEvent(() => [...fingers.current.keys()].forEach((k) => hold(k, null)));
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e),
      blur = () => letGo();
    addEventListener("keydown", key, true);
    addEventListener("keyup", key, true);
    addEventListener("blur", blur);
    return () => {
      removeEventListener("keydown", key, true);
      removeEventListener("keyup", key, true);
      removeEventListener("blur", blur);
    };
  }, []);
  // The keys move under what still sounds: they are lit again as they are.
  useEffect(() => {
    for (const n of fingers.current.values()) latest(n, true);
  }, [low]);

  const under = (e: React.PointerEvent) => {
    const n = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset.n;
    return n ? Number(n) : null;
  };
  const lift = (e: React.PointerEvent) => hold(e.pointerId, null);
  const shown = Array.from({ length: (small ? 1 : 2) * 12 + 1 }, (_, i) => low + i),
    wide = 100 / shown.filter((n) => !isBlack(n)).length;
  return (
    <section className="vg-organ" aria-label="L'orgue">
      <button type="button" className="vg-organ-up" onClick={onLeave}>
        Quitter l&apos;orgue
      </button>
      <div className="vg-organ-row" role="group" aria-label="Les morceaux que l'orgue joue tout seul">
        {PIECES.map(([name, by], i) => (
          <button key={name} type="button" aria-pressed={piece === i} onClick={() => play(i)}>
            <b>{name}</b>
            <span>{by}</span>
          </button>
        ))}
      </div>
      <div className="vg-organ-row" role="group" aria-label="Les jeux de l'orgue">
        {STOPS.map(([name], i) => (
          <button key={name} type="button" aria-pressed={!!((stops >> i) & 1)} onClick={() => setStops((s) => s ^ (1 << i) || s)}>
            {name}
          </button>
        ))}
      </div>
      <div className="vg-organ-board">
        <button type="button" disabled={low <= 36} onClick={() => setLow(low - 12)}>
          Plus grave
        </button>
        <div
          ref={keys}
          className="vg-organ-keys"
          onPointerDown={(e) => {
            e.preventDefault();
            // The finger goes from key to key.
            (e.target as Element).releasePointerCapture?.(e.pointerId);
            hold(e.pointerId, under(e));
          }}
          onPointerMove={(e) => fingers.current.has(e.pointerId) && hold(e.pointerId, under(e))}
          onPointerUp={lift}
          onPointerCancel={lift}
          onPointerLeave={lift}
        >
          {shown.map((n) => {
            const left = shown.filter((q) => q < n && !isBlack(q)).length * wide;
            return <i key={n} data-n={n} className={isBlack(n) ? "vg-black" : ""} style={isBlack(n) ? { left: `${left - wide * 0.31}%`, width: `${wide * 0.62}%` } : { left: `${left}%`, width: `${wide}%` }} />;
          })}
        </div>
        <button type="button" disabled={low >= 72} onClick={() => setLow(low + 12)}>
          Plus aigu
        </button>
      </div>
      <p className="vg-organ-hint">Au clavier : la rangée du bas (W X C V…) pour les graves, celle du haut (A Z E R…) pour les aigus.</p>
    </section>
  );
}
