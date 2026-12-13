"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gameById } from "@/modules/arcade/domain/games";
import { enqueue, dequeue, flushQueue, newClientId, send, type PendingScore, type ScoreResult } from "./scoreQueue";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const KEPT = "Le CLHUB se met à jour : ton score est gardé sur ton téléphone et partira tout seul.";

/**
 * Sends a finished game's score and keeps what it changed on the boards. The score is written to the phone first, then
 * sent (again a few times if an update of the site is in progress); whatever is still waiting leaves with the next game.
 */
export function useScore(gameId: string) {
  const router = useRouter();
  const [result, setResult] = useState<ScoreResult | null>(null);

  useEffect(() => {
    void flushQueue();
    const online = () => void flushQueue();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, []);

  const submit = useCallback(
    async (score: number, how: { level?: number; seconds?: number } = {}) => {
      const pending: PendingScore = { game: gameId, score, clientId: newClientId(), playedAt: Date.now(), rules: gameById(gameId)?.rules, ...how };
      enqueue(pending);
      setResult(null);
      for (const wait of [0, 2500, 7000, 20000]) {
        if (wait) await sleep(wait);
        const r = await send(pending);
        if (r.kind === "done") {
          dequeue(pending.clientId);
          setResult({ ok: true, ...r.outcome });
          // The next game is played against the new record, and the boards below show it.
          if (r.outcome.club || r.outcome.weekLeader || r.outcome.personalBest) router.refresh();
          return;
        }
        if (r.kind === "refused") {
          dequeue(pending.clientId);
          setResult({ ok: false, message: r.message });
          return;
        }
        setResult({ ok: false, kept: true, message: KEPT });
      }
    },
    [gameId, router],
  );
  return { result, submit, reset: () => setResult(null) };
}

/**
 * « Figer » the page while a game is on: no scrolling, no pull-to-refresh, no selection under a thumb
 * that slips off an arrow. The cabinet is brought into view when the game starts; everything is
 * released at game over (or on leaving the page).
 */
export function useGameLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    root.dataset.arcadePlaying = "1";
    document.querySelector("[data-arcade-cabinet]")?.scrollIntoView({ block: "center" });
    // iOS Safari ignores overflow:hidden on body for touch drags: stop them where they start.
    const stop = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-arcade-cabinet]") && e.cancelable) e.preventDefault();
    };
    const noMenu = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-arcade-cabinet]")) e.preventDefault();
    };
    document.addEventListener("touchmove", stop, { passive: false });
    document.addEventListener("contextmenu", noMenu);
    return () => {
      delete root.dataset.arcadePlaying;
      document.removeEventListener("touchmove", stop);
      document.removeEventListener("contextmenu", noMenu);
    };
  }, [active]);
}

/**
 * Pause: the button, Espace (or P, Échap), and an automatic pause when the page is hidden (a call, another app).
 * `pausedRef` is for the game loops (they read it every frame); `paused` is for drawing the curtain.
 */
export function usePause(active: boolean) {
  const ref = useRef(false);
  const activeRef = useRef(active);
  const [paused, setPaused] = useState(false);
  // How long the game has really been played (the time spent paused is left out), for the admin's figures.
  const clock = useRef<{ since: number | null; pausedAt: number | null; pausedMs: number }>({ since: null, pausedAt: null, pausedMs: 0 });
  const set = useCallback((v: boolean) => {
    const c = clock.current;
    if (v && !ref.current) c.pausedAt = Date.now();
    else if (!v && c.pausedAt !== null) {
      c.pausedMs += Date.now() - c.pausedAt;
      c.pausedAt = null;
    }
    ref.current = v;
    setPaused(v);
  }, []);
  useEffect(() => {
    activeRef.current = active;
    if (active && clock.current.since === null) clock.current = { since: Date.now(), pausedAt: null, pausedMs: 0 };
  }, [active]);
  const seconds = useCallback(() => {
    const c = clock.current;
    if (c.since === null) return 0;
    const now = c.pausedAt ?? Date.now();
    return Math.max(0, Math.round((now - c.since - c.pausedMs) / 1000));
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "p" || e.key === "P" || e.key === "Escape") && activeRef.current) {
        e.preventDefault();
        set(!ref.current);
      }
    };
    const onHide = () => {
      if (document.hidden && activeRef.current) set(true);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [set]);
  return {
    paused: paused && active,
    pausedRef: ref,
    seconds,
    toggle: () => activeRef.current && set(!ref.current),
    resume: () => {
      set(false);
      // A new game starts a new clock (its `active` turns false between two games, so it restarts by itself).
      if (!activeRef.current) clock.current = { since: null, pausedAt: null, pausedMs: 0 };
    },
  };
}

/** The pause key, always at the bottom left of the controls (the icon turns to ▶ while paused). */
/**
 * The arcade's keys, one look for every pad: a raised plastic key with a lit rim that sinks and glows cyan under the
 * thumb. Size and layout stay with each game.
 */
export const KEY =
  "select-none rounded-xl border-2 border-b-[6px] border-[color-mix(in_srgb,var(--neon,#29e0ff)_80%,#4a4a80)] border-b-[color-mix(in_srgb,var(--neon,#29e0ff)_45%,#1d1d3d)] bg-gradient-to-b from-[color-mix(in_srgb,var(--neon,#29e0ff)_55%,#34345e)] to-[color-mix(in_srgb,var(--neon,#29e0ff)_32%,#1e1e3c)] text-[color-mix(in_srgb,var(--neon,#29e0ff)_22%,#ffffff)] shadow-[0_3px_0_#05050a,inset_0_1px_0_rgba(255,255,255,0.3)] transition-[transform,box-shadow] duration-75 active:translate-y-[3px] active:border-b-2 active:border-[var(--neon,#29e0ff)] active:text-[var(--neon,#29e0ff)] active:shadow-[0_0_16px_var(--neon,#29e0ff),inset_0_1px_0_rgba(255,255,255,0.3)] [touch-action:none]";
/** The same key, in the torch's warm yellow. */
export const KEY_GOLD =
  "select-none rounded-xl border-2 border-b-[6px] border-[#a88f45] border-b-[#5e4f20] bg-gradient-to-b from-[#5a4c20] to-[#2a2410] text-[#ffe9a0] shadow-[0_3px_0_#05050a,inset_0_1px_0_rgba(255,255,255,0.3)] transition-[transform,box-shadow] duration-75 active:translate-y-[3px] active:border-b-2 active:border-[#ffe9a0] active:shadow-[0_0_14px_rgba(255,233,160,0.55),inset_0_1px_0_rgba(255,255,255,0.3)]";

/** The well the keys sit in (and the joystick's zone): the game's colour, much lighter than the screen. */
export const WELL = "border-2 border-[color-mix(in_srgb,var(--neon,#29e0ff)_55%,#2d2d52)] bg-[color-mix(in_srgb,var(--neon,#29e0ff)_26%,#1c1c38)] shadow-[inset_0_2px_10px_rgba(0,0,0,0.55)]";

export function PauseButton({ show, paused, onToggle }: { show: boolean; paused?: boolean; onToggle: () => void }) {
  if (!show) return null;
  return (
    <button
      type="button"
      aria-label="Pause"
      onClick={onToggle}
      className={`grid h-16 w-16 place-items-center text-xl ${KEY}`}
    >
      {paused ? "▶" : "❚❚"}
    </button>
  );
}

/** Under the screen: pause at the left, the arrows in the middle, an extra action at the right (when a game has one). */
type Way = "up" | "down" | "left" | "right";

/** The joystick itself: base, shaft and red ball, leaning with the thumb. */
function StickArt({ kx, ky, style, className = "" }: { kx: number; ky: number; style?: React.CSSProperties; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 120" className={`pointer-events-none absolute h-[7.5rem] w-[7.5rem] -translate-x-1/2 -translate-y-1/2 overflow-visible ${className}`} style={style}>
            <defs>
              <radialGradient id="stick-ball" cx="35%" cy="30%" r="75%">
                <stop offset="0" stopColor="#ff9aa6" />
                <stop offset="0.45" stopColor="#e8283f" />
                <stop offset="1" stopColor="#7a0f1f" />
              </radialGradient>
              <radialGradient id="stick-base" cx="50%" cy="45%" r="60%">
                <stop offset="0" stopColor="#2c2c4c" />
                <stop offset="1" stopColor="#10101f" />
              </radialGradient>
            </defs>
            <ellipse cx="60" cy="68" rx="40" ry="34" fill="#000" opacity="0.45" />
            <circle cx="60" cy="60" r="38" fill="url(#stick-base)" stroke="#29e0ff" strokeOpacity="0.55" strokeWidth="2" />
            <circle cx="60" cy="60" r="12" fill="#05050a" stroke="#3a3a66" strokeWidth="2" />
            <line x1="60" y1="60" x2={60 + kx * 1.5} y2={60 + ky * 1.5 - 8} stroke="#9aa0c8" strokeWidth="8" strokeLinecap="round" />
            <line x1="60" y1="60" x2={60 + kx * 1.5} y2={60 + ky * 1.5 - 8} stroke="#e8ebff" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.7" transform="translate(-1.5 -1)" />
            <circle cx={60 + kx * 1.8} cy={60 + ky * 1.8 - 14} r="18" fill="url(#stick-ball)" style={{ filter: "drop-shadow(0 0 6px rgba(232,40,63,0.7))" }} />
            <ellipse cx={60 + kx * 1.8 - 6} cy={60 + ky * 1.8 - 21} rx="6" ry="4" fill="#fff" opacity="0.7" />
          </svg>
  );
}

/**
 * A floating joystick: the thumb lands anywhere on the pad, that spot becomes the centre, and sliding the thumb
 * from there gives the direction. The centre trails the thumb once it goes past the reach, so turning never needs a
 * long trip back: a short slide is always enough.
 */
export function Stick({ onDir }: { onDir: (d: Way) => void }) {
  const zone = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const last = useRef<Way | null>(null);
  const [view, setView] = useState<{ ox: number; oy: number; kx: number; ky: number } | null>(null);
  const REACH = 13; // the centre trails the thumb at this distance: a turn is a short flick, not a trip
  const DEAD = 5; // below this, the thumb is just resting
  const frame = useRef(0);
  const move = (e: React.PointerEvent) => {
    const o = origin.current;
    const rect = zone.current?.getBoundingClientRect();
    if (!o || !rect) return;
    let dx = e.clientX - rect.left - o.x;
    let dy = e.clientY - rect.top - o.y;
    const dist = Math.hypot(dx, dy);
    if (dist > REACH) {
      // the centre follows the thumb, so the thumb stays within one short slide of it
      o.x += dx * (1 - REACH / dist);
      o.y += dy * (1 - REACH / dist);
      dx = e.clientX - rect.left - o.x;
      dy = e.clientY - rect.top - o.y;
    }
    // the picture follows once per frame; the direction below does not wait for it
    const seen = { ox: o.x, oy: o.y, kx: (dx * 22) / REACH, ky: (dy * 22) / REACH }; // drawn at the same size as before
    if (!frame.current) frame.current = requestAnimationFrame(() => ((frame.current = 0), setView(seen)));
    if (Math.hypot(dx, dy) < DEAD) return;
    const horizontal = last.current === "left" || last.current === "right";
    const wantsHorizontal = last.current === null ? Math.abs(dx) >= Math.abs(dy) : horizontal ? Math.abs(dx) * 1.2 >= Math.abs(dy) : Math.abs(dx) > Math.abs(dy) * 1.2;
    const d: Way = wantsHorizontal ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    if (d !== last.current) {
      last.current = d;
      onDir(d);
    }
  };
  const end = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    origin.current = null;
    last.current = null;
    setView(null);
  };
  return (
    <div
      ref={zone}
      role="group"
      aria-label="Joystick : pose le pouce et glisse"
      className={`relative mx-auto h-[15.5rem] w-[15.5rem] select-none overflow-hidden rounded-3xl ${WELL} [touch-action:none] md:hidden`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.setPointerCapture(e.pointerId);
        origin.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        last.current = null;
        setView({ ox: origin.current.x, oy: origin.current.y, kx: 0, ky: 0 });
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {!view && (
        <>
          <StickArt kx={0} ky={0} className="left-1/2 top-[44%] opacity-90" />
          <p className="pointer-events-none absolute inset-x-0 bottom-4 px-6 text-center text-xl uppercase leading-tight tracking-widest text-[#8a8aa8]">Pose le pouce ici, puis glisse</p>
        </>
      )}
      {view && (
        <>
          <StickArt style={{ left: view.ox, top: view.oy }} kx={view.kx} ky={view.ky} />
        </>
      )}
    </div>
  );
}

const PAD_KEY = "arcade-pad";
const padListeners = new Set<() => void>();
const readPad = (): "arrows" | "stick" => {
  try {
    return localStorage.getItem(PAD_KEY) === "stick" ? "stick" : "arrows";
  } catch {
    return "arrows";
  }
};

/** The touch controls, as arrows or as a joystick: the choice is remembered on this phone. */
export function PadChoice({ onDir }: { onDir: (d: Way) => void }) {
  const mode = useSyncExternalStore(
    (cb) => {
      padListeners.add(cb);
      return () => void padListeners.delete(cb);
    },
    readPad,
    () => "arrows" as const,
  );
  const choose = (m: "arrows" | "stick") => {
    try {
      localStorage.setItem(PAD_KEY, m);
    } catch {
      /* private mode: the choice just doesn't stick */
    }
    padListeners.forEach((f) => f());
  };
  const tab = (on: boolean) => `min-h-11 flex-1 rounded-md border-2 px-3 text-lg uppercase tracking-widest ${on ? "border-[var(--neon,#29e0ff)] bg-[color-mix(in_srgb,var(--neon,#29e0ff)_22%,#1c1c38)] text-[color-mix(in_srgb,var(--neon,#29e0ff)_30%,#fff)] shadow-[0_0_10px_var(--neon,#29e0ff)]" : "border-[color-mix(in_srgb,var(--neon,#29e0ff)_35%,#2d2d52)] bg-[color-mix(in_srgb,var(--neon,#29e0ff)_10%,#1c1c38)] text-[#b8b8d4]"}`;
  return (
    <div className="flex flex-col gap-2 md:hidden">
      {mode === "stick" ? <Stick onDir={onDir} /> : <DPad onDir={onDir} />}
      <div className="mx-auto flex w-[15.5rem] gap-2" role="group" aria-label="Type de commandes">
        <button type="button" aria-pressed={mode === "arrows"} className={tab(mode === "arrows")} onClick={() => choose("arrows")}>
          Flèches
        </button>
        <button type="button" aria-pressed={mode === "stick"} className={tab(mode === "stick")} onClick={() => choose("stick")}>
          Joystick
        </button>
      </div>
    </div>
  );
}

export function PadRow({ left, right, cross, children }: { left?: React.ReactNode; right?: React.ReactNode; cross?: boolean; children?: React.ReactNode }) {
  // Around the arrow cross, the side buttons sit in its two empty top corners: side by side they would squeeze it.
  if (cross)
    return (
      <div className="bg-[color-mix(in_srgb,var(--neon,#29e0ff)_16%,#151530)] px-3 pb-3 pt-3" onContextMenu={(e) => e.preventDefault()}>
        <div className="relative mx-auto min-h-16 max-w-[22rem]">
          {children}
          <div className="absolute left-0 top-0">{left}</div>
          <div className="absolute right-0 top-0">{right}</div>
        </div>
      </div>
    );
  return (
    <div className="grid min-h-16 grid-cols-[1fr_auto_1fr] items-end gap-2 bg-[color-mix(in_srgb,var(--neon,#29e0ff)_16%,#151530)] px-3 pb-3 pt-3" onContextMenu={(e) => e.preventDefault()}>
      <div className="flex justify-start">{left}</div>
      <div>{children}</div>
      <div className="flex justify-end">{right}</div>
    </div>
  );
}

/** The screen while paused: it hides the board (no thinking time for free) until « Reprendre ». */
/** The pause screen: carry on, or drop this game and start a fresh one (the unfinished score is not kept). */
export function PauseCurtain({ paused, onResume, onRestart }: { paused: boolean; onResume: () => void; onRestart?: () => void }) {
  if (!paused) return null;
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/90 p-4 text-center" onTouchStart={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}>
      <p className="text-5xl uppercase tracking-[0.2em] text-[#29e0ff]" style={{ textShadow: "0 0 18px #29e0ff" }}>
        Pause
      </p>
      <button type="button" onClick={onResume} className="min-h-12 rounded-md border-2 border-[#29e0ff] px-6 text-2xl uppercase tracking-widest text-[#29e0ff] hover:bg-[#29e0ff]/15" style={{ textShadow: "0 0 8px #29e0ff" }}>
        Reprendre
      </button>
      {onRestart && <Restart onRestart={onRestart} />}
      <p className="text-lg text-[#8a8aa8]">ou Espace</p>
    </div>
  );
}

/** « Recommencer » on the pause screen asks first: the game under way would be lost. */
function Restart({ onRestart }: { onRestart: () => void }) {
  const [asked, setAsked] = useState(false);
  const plain = "min-h-11 rounded-md border-2 border-[#2d2d52] px-5 text-xl uppercase tracking-widest text-[#e8e8f4] hover:bg-white/10";
  if (!asked)
    return (
      <button type="button" onClick={() => setAsked(true)} className={plain}>
        Recommencer
      </button>
    );
  return (
    <div role="group" aria-label="Recommencer la partie" className="flex flex-col items-center gap-2">
      <p className="text-xl text-[#ffcc29]">Cette partie sera perdue.</p>
      <button type="button" onClick={onRestart} className="min-h-11 rounded-md border-2 border-[#ff4d5e] px-5 text-xl uppercase tracking-widest text-[#ff4d5e] hover:bg-[#ff4d5e]/15">
        Oui, recommencer
      </button>
      <button type="button" onClick={() => setAsked(false)} className={plain}>
        Garder ma partie
      </button>
    </div>
  );
}

/** « HI 1 240 » and how far from it you are: the arcade's own challenge, against the club's record. */
export function HiLine({ best, score, better = "high" }: { best: number | null; score: number; better?: "high" | "low"; unit?: string }) {
  // Both records are written above the screen: here, only how the game under way stands against the club's.
  if (best === null || better === "low" || score <= 0) return <span aria-hidden>&nbsp;</span>;
  if (score > best) return <span className="animate-pulse whitespace-nowrap text-[#ffcc29]">RECORD BATTU !</span>;
  return <span className="whitespace-nowrap text-base text-[#8a8aa8]">record dans {new Intl.NumberFormat("fr-FR").format(best - score + 1)}</span>;
}

export function Banner({ result }: { result: ScoreResult | null }) {
  if (!result) return null;
  if (!result.ok) return <p className={`text-lg ${result.kept ? "text-[#ffcc29]" : "text-[#ff4d5e]"}`}>{result.message}</p>;
  const line = result.club ? "RECORD DU CLUB !" : result.weekLeader ? "N°1 DE LA SEMAINE !" : result.personalBest ? "NOUVEAU RECORD PERSO !" : "Score enregistré";
  return <p className={`text-xl uppercase tracking-widest ${result.club || result.weekLeader || result.personalBest ? "animate-pulse text-[#ffcc29]" : "text-[#8a8aa8]"}`}>{line}</p>;
}

/** The screen's end-of-game curtain. */
export function Curtain({ title, lines, onAgain, children }: { title: string; lines: string[]; onAgain: () => void; children?: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/80 p-4 text-center">
      <p className="text-5xl uppercase tracking-[0.2em] text-[#ff3ec9]" style={{ textShadow: "0 0 18px #ff3ec9" }}>
        {title}
      </p>
      {lines.map((l) => (
        <p key={l} className="text-2xl text-[#e8e8f4]">
          {l}
        </p>
      ))}
      {children}
      <button type="button" onClick={onAgain} className="mt-2 min-h-12 rounded-md border-2 border-[#29e0ff] px-6 text-2xl uppercase tracking-widest text-[#29e0ff] hover:bg-[#29e0ff]/15" style={{ textShadow: "0 0 8px #29e0ff" }}>
        Rejouer
      </button>
    </div>
  );
}

/** Four big arrows for a thumb: the arcade's touch controls (phones only). */
export function DPad({ onDir }: { onDir: (d: "up" | "down" | "left" | "right") => void }) {
  const b = `grid h-20 w-20 place-items-center text-3xl ${KEY}`;
  return (
    <div className={`grid w-fit grid-cols-3 gap-1.5 rounded-3xl p-2 ${WELL} max-md:mx-auto md:hidden`} aria-label="Commandes" onContextMenu={(e) => e.preventDefault()}>
      <span />
      <button type="button" className={b} onPointerDown={() => onDir("up")} aria-label="Haut">
        ▲
      </button>
      <span />
      <button type="button" className={b} onPointerDown={() => onDir("left")} aria-label="Gauche">
        ◀
      </button>
      <button type="button" className={b} onPointerDown={() => onDir("down")} aria-label="Bas">
        ▼
      </button>
      <button type="button" className={b} onPointerDown={() => onDir("right")} aria-label="Droite">
        ▶
      </button>
    </div>
  );
}
