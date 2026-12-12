"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dailySeed, isSolved, moveName, scrambleOf, solvedCube, type Cube as CubeState, type Face, type Move } from "@/modules/arcade/domain/cube";
import { STEPS, demoOf, movesOf } from "@/modules/arcade/domain/cubeTutorial";
import { Banner, Curtain, PauseButton, PauseCurtain, useGameLock, usePause, useScore } from "../useScore";
import { CubeStage, type StageApi } from "./CubeStage";

type Mode = "home" | "learn" | "timed" | "free";
type Phase = "ready" | "mixing" | "playing" | "done";

const FACES: { face: Face; name: string }[] = [
  { face: "U", name: "haut" },
  { face: "D", name: "bas" },
  { face: "L", name: "gauche" },
  { face: "R", name: "droite" },
  { face: "F", name: "face" },
  { face: "B", name: "dos" },
];
const KEYS: Record<string, Face> = { u: "U", d: "D", l: "L", r: "R", f: "F", b: "B" };
const MIX_MS = 70;

/** 0.0 s up to a minute, then 1:05. */
function clock(ms: number) {
  const s = ms / 1000;
  return s < 60 ? `${s.toFixed(1)} s` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

const btn = "min-h-12 rounded-md border-2 px-3 text-2xl uppercase tracking-widest select-none disabled:opacity-40";
const CYAN = `${btn} border-[#29e0ff] text-[#29e0ff] hover:bg-[#29e0ff]/15`;
const PINK = `${btn} border-[#ff3ec9] text-[#ff3ec9] hover:bg-[#ff3ec9]/15`;
const GREEN = `${btn} border-[#39ffb0] text-[#39ffb0] hover:bg-[#39ffb0]/15`;

function TurnButton({ face, name, turns, disabled, onTurn }: { face: Face; name: string; turns: 1 | -1; disabled: boolean; onTurn: (face: Face, turns: 1 | -1) => void }) {
  return (
    <button
      type="button"
      aria-label={`${name}${turns < 0 ? ", sens inverse" : ""}`}
      className="grid min-h-14 place-items-center rounded-lg border-2 border-[#2d2d52] bg-[#12122a] py-1 leading-none text-[#e8e8f4] active:bg-[#2d2d52] disabled:opacity-40 [touch-action:none]"
      disabled={disabled}
      onPointerDown={(e) => {
        e.preventDefault();
        onTurn(face, turns);
      }}
    >
      <span className="text-3xl">
        {face}
        {turns < 0 ? "’" : ""}
      </span>
      <span className="text-xs uppercase tracking-widest text-[#8a8aa8]">{name}</span>
    </button>
  );
}

export function Cube({ best }: { best: number | null }) {
  void best;
  const stage = useRef<StageApi>(null);
  const [mode, setMode] = useState<Mode>("home");
  const [phase, setPhase] = useState<Phase>("ready");
  const phaseRef = useRef<Phase>("ready");
  const startedRef = useRef(false);
  const [started, setStarted] = useState(false);
  const elapsed = useRef(0);
  const [time, setTime] = useState(0);
  const [doneMs, setDoneMs] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [step, setStep] = useState(0);
  const [demo, setDemo] = useState<{ at: number; done: boolean }>({ at: -1, done: false });
  const { result, submit, reset } = useScore("cube");
  useGameLock(mode !== "home");
  const { paused, pausedRef, toggle, resume } = usePause(mode === "timed" && phase === "playing" && started);

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const clearTimers = () => {
    for (const t of timers.current) clearTimeout(t);
    timers.current = [];
  };
  const setPhaseBoth = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => () => clearTimers(), []);

  // The clock runs from the first turn, and only while the game is not paused.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      if (phaseRef.current === "playing" && startedRef.current && !pausedRef.current) {
        elapsed.current += Math.min(100, dt);
        setTime((t) => (Math.floor(elapsed.current / 100) !== Math.floor(t / 100) ? elapsed.current : t));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pausedRef]);

  const showStep = useCallback((n: number) => {
    clearTimers();
    stage.current?.stop();
    stage.current?.set(demoOf(STEPS[n]!).start);
    setStep(n);
    setDemo({ at: -1, done: false });
  }, []);

  function enter(next: Mode) {
    clearTimers();
    stage.current?.stop();
    stage.current?.set(solvedCube());
    resume();
    reset();
    startedRef.current = false;
    setStarted(false);
    elapsed.current = 0;
    setTime(0);
    setPhaseBoth("ready");
    setMode(next);
    if (next === "learn") showStep(0);
  }

  // The tutorial: watch the move, slowly, then see it again if needed.
  function watch() {
    const s = STEPS[step]!;
    clearTimers();
    stage.current?.stop();
    stage.current?.set(demoOf(s).start);
    setDemo({ at: -1, done: false });
    const moves = movesOf(s);
    later(() => {
      stage.current?.play(moves, 600);
      moves.forEach((_, i) => later(() => setDemo({ at: i, done: false }), i * 600 + 20));
      later(() => setDemo({ at: -1, done: true }), moves.length * 600 + 100);
    }, 350);
  }

  // The chrono: the day's shuffle, played fast, then the clock waits for the first turn.
  function mix() {
    clearTimers();
    reset();
    resume();
    startedRef.current = false;
    setStarted(false);
    elapsed.current = 0;
    setTime(0);
    setPhaseBoth("mixing");
    stage.current?.stop();
    stage.current?.set(solvedCube());
    const moves = scrambleOf(dailySeed(new Date()));
    stage.current?.play(moves, MIX_MS);
    later(() => setPhaseBoth("playing"), moves.length * MIX_MS + 300);
  }

  const finish = useCallback(
    (cube: CubeState) => {
      if (!isSolved(cube) || phaseRef.current !== "playing" || !startedRef.current) return;
      setPhaseBoth("done");
      setDoneMs(elapsed.current);
      const seconds = Math.max(1, Math.round(elapsed.current / 1000));
      void submit(seconds, { seconds });
    },
    [submit],
  );

  const turn = useCallback(
    (face: Face, turns: 1 | -1) => {
      if (pausedRef.current) return;
      if (mode === "timed") {
        if (phaseRef.current !== "playing") return;
        if (!startedRef.current) {
          startedRef.current = true;
          setStarted(true);
        }
      } else if (mode !== "free") return;
      stage.current?.play([{ face, turns }], 170, true);
    },
    [mode, pausedRef],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const face = KEYS[e.key.toLowerCase()];
      if (!face) return;
      e.preventDefault();
      turn(face, e.shiftKey ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn]);

  const s = STEPS[step]!;
  const stepMoves: Move[] = movesOf(s);
  const lastStep = step === STEPS.length - 1;
  const title = mode === "learn" ? "Apprendre" : mode === "timed" ? "Chrono" : mode === "free" ? "Libre" : "";

  return (
    <div className="select-none">
      <div className="flex items-center justify-between gap-2 bg-black px-4 pt-2 text-2xl uppercase tracking-widest text-[#ff3ec9]">
        {mode === "home" ? (
          <span className="text-xl text-[#8a8aa8]">Un Rubik’s cube néon</span>
        ) : (
          <button type="button" onClick={() => enter("home")} className="min-h-11 whitespace-nowrap text-[#8a8aa8] hover:text-[#e8e8f4]" aria-label="Retour au menu du Cube">
            ◀ {title}
          </button>
        )}
        {mode === "learn" && (
          <span className="whitespace-nowrap">
            Étape <span className="text-[#e8e8f4]">{step + 1}</span> / {STEPS.length}
          </span>
        )}
        {mode === "timed" && (
          <span className="whitespace-nowrap tabular-nums text-[#e8e8f4]" data-testid="cube-time">
            {clock(time)}
          </span>
        )}
      </div>
      {mode === "learn" && (
        <div className="flex justify-center gap-2 bg-black pb-1 pt-1" aria-hidden>
          {STEPS.map((_, i) => (
            <i key={i} className={`h-3 w-3 rounded-full ${i < step ? "bg-[#39ffb0]" : i === step ? "bg-[#ffcc29]" : "bg-[#2d2d52]"}`} />
          ))}
        </div>
      )}

      <div className="relative bg-black">
        <CubeStage
          ref={stage}
          label="Le cube"
          spin={mode === "home"}
          lightUp={mode === "learn" ? s.lit : null}
          onTurn={(cube) => {
            if (mode === "timed") finish(cube);
          }}
        />
        <PauseCurtain paused={paused} onResume={resume} onRestart={mix} />
        {mode === "timed" && phase === "done" && (
          <Curtain title="Résolu !" lines={[clock(doneMs)]} onAgain={mix}>
            <Banner result={result} />
          </Curtain>
        )}
      </div>

      {mode === "timed" && (
        <div className="flex min-h-[4.75rem] flex-col items-center justify-center gap-1 bg-black px-4 text-center">
          {phase === "ready" && (
            <>
              <p className="text-lg text-[#cfd3ff]">Le mélange du jour : le même pour tout le club.</p>
              <button type="button" className={PINK} onClick={mix}>
                Mélanger
              </button>
            </>
          )}
          {phase === "mixing" && <p className="text-xl uppercase tracking-widest text-[#8a8aa8]">Mélange…</p>}
          {phase === "playing" && !started && <p className="animate-pulse text-xl uppercase tracking-widest text-[#e8e8f4]">Le chrono part au premier quart de tour</p>}
        </div>
      )}

      {mode === "home" && (
        <div className="flex flex-col gap-3 bg-black px-4 pb-4 pt-2">
          <button type="button" className={GREEN} onClick={() => enter("learn")}>
            Apprendre
            <span className="block text-base normal-case tracking-normal text-[#8ff5cf]">7 étapes pour le résoudre toi-même</span>
          </button>
          <button type="button" className={PINK} onClick={() => enter("timed")}>
            Chrono
            <span className="block text-base normal-case tracking-normal text-[#ff9be0]">Mélange, puis résous-le : ton temps est ton score</span>
          </button>
          <button type="button" className={CYAN} onClick={() => enter("free")}>
            Jouer librement
            <span className="block text-base normal-case tracking-normal text-[#8ee9ff]">Tourne-le comme tu veux, sans score</span>
          </button>
        </div>
      )}

      {mode === "learn" && (
        <div className="flex flex-col items-center gap-2 bg-black px-4 pb-4 pt-1 text-center">
          <p className="text-3xl uppercase tracking-widest text-[#ffcc29]">{s.title}</p>
          <p className="text-xl leading-tight text-[#e8e8f4]">{s.goal}</p>
          <p className="text-lg leading-tight text-[#cfd3ff] [text-align:justify]">{s.how}</p>
          <div className="flex flex-wrap justify-center gap-1" aria-label={`Mouvement : ${s.alg}`}>
            {stepMoves.map((m, i) => (
              <span key={i} className={`min-w-11 rounded-md border-2 px-2 text-3xl ${demo.at === i ? "border-[#ffcc29] text-[#ffcc29] shadow-[0_0_12px_#ffcc29]" : "border-[#2d2d52] bg-[#12122a] text-[#e8e8f4]"}`}>
                {moveName(m)}
              </span>
            ))}
          </div>
          <p className="text-base text-[#8a8aa8]">{s.effect}</p>
          <div className="mt-1 grid w-full grid-cols-3 gap-2">
            <button type="button" className={`${CYAN} whitespace-nowrap px-1! text-xl! tracking-wider!`} disabled={step === 0} onClick={() => showStep(step - 1)}>
              ◀ Avant
            </button>
            <button type="button" className={`${PINK} whitespace-nowrap px-1! text-xl! tracking-wider!`} onClick={watch}>
              {demo.done ? "Revoir" : "Montre-moi"}
            </button>
            {lastStep ? (
              <button type="button" className={`${GREEN} whitespace-nowrap px-1! text-xl! tracking-wider!`} onClick={() => enter("timed")}>
                Au chrono !
              </button>
            ) : (
              <button type="button" className={`${GREEN} whitespace-nowrap px-1! text-xl! tracking-wider!`} onClick={() => showStep(step + 1)}>
                Suite ▶
              </button>
            )}
          </div>
        </div>
      )}

      {(mode === "timed" || mode === "free") && (
        <div className="bg-black px-3 pb-3 pt-1" onContextMenu={(e) => e.preventDefault()}>
          <div className="mx-auto grid max-w-[22rem] grid-cols-4 gap-2" role="group" aria-label="Quarts de tour">
            {FACES.flatMap(({ face, name }) => ([1, -1] as const).map((turns) => <TurnButton key={`${face}${turns}`} face={face} name={name} turns={turns} disabled={mode === "timed" && phase !== "playing"} onTurn={turn} />))}
          </div>
          <div className="mx-auto mt-2 flex max-w-[22rem] items-center justify-between gap-2">
            {mode === "timed" ? <PauseButton show={phase === "playing" && started} paused={paused} onToggle={toggle} /> : <span />}
            {mode === "free" && (
              <button
                type="button"
                className={PINK}
                onClick={() => {
                  stage.current?.stop();
                  stage.current?.set(solvedCube());
                  stage.current?.play(scrambleOf(Math.floor(Math.random() * 1e9)), MIX_MS);
                }}
              >
                Mélanger
              </button>
            )}
            {mode === "free" && (
              <button type="button" className={CYAN} onClick={() => {
                stage.current?.stop();
                stage.current?.set(solvedCube());
              }}>
                Remettre
              </button>
            )}
          </div>
          <p className="mt-1 text-center text-base text-[#8a8aa8]">Glisse sur le cube pour le tourner. Au clavier : U D L R F B, avec Maj pour l’autre sens.</p>
        </div>
      )}
    </div>
  );
}
