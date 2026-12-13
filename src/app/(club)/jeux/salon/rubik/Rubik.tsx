"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dailySeed, isSolved, moveName, scrambleOf, solvedCube, type Cube as CubeState, type Face, type Move } from "@/modules/salon/domain/cube";
import { STEPS, demoOf, movesOf } from "@/modules/salon/domain/cubeTutorial";
import { Plant } from "../Decor";
import { P, SERIF } from "../palette";
import { CubeStage, type StageApi } from "./CubeStage";

type Mode = "home" | "learn" | "daily" | "free";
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
const MIX_MS = 80;

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6f8c68]";
const soft = (bg: string, fg: string) => `${ring} min-h-12 rounded-2xl px-4 text-center text-base font-bold transition active:translate-y-px disabled:opacity-40`.concat(` ${bg} ${fg}`);
const SAGE = soft("bg-[#b9cdb0]", "text-[#2f4a33]");
const BLUSH = soft("bg-[#f2c9c4]", "text-[#7a3f3a]");
const SKY = soft("bg-[#c4d9e8]", "text-[#2f4d63]");

function TurnButton({ face, name, turns, disabled, onTurn }: { face: Face; name: string; turns: 1 | -1; disabled: boolean; onTurn: (face: Face, turns: 1 | -1) => void }) {
  return (
    <button
      type="button"
      aria-label={`${name}${turns < 0 ? ", sens inverse" : ""}`}
      className={`${ring} grid min-h-14 select-none place-items-center rounded-2xl border-[1.5px] border-b-4 bg-[#fffaf0] py-1 leading-none text-[#4a4a40] transition active:translate-y-[2px] active:border-b-[1.5px] active:bg-[#f3ecd8] disabled:opacity-40 [touch-action:none]`}
      style={{ borderColor: turns < 0 ? P.blush : P.sage }}
      disabled={disabled}
      onPointerDown={(e) => {
        e.preventDefault();
        onTurn(face, turns);
      }}
    >
      <span className={`text-2xl font-bold ${SERIF}`}>
        {face}
        {turns < 0 ? "’" : ""}
      </span>
      <span className="text-[0.7rem] uppercase tracking-wider" style={{ color: P.muted }}>
        {name}
      </span>
    </button>
  );
}

function Choice({ tone, icon, title, text, onClick }: { tone: string; icon: string; title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${ring} flex w-full items-center gap-3 rounded-[1.4rem] border-[1.5px] p-3.5 text-left shadow-[0_10px_24px_-16px_rgba(90,70,40,.4)] transition hover:-translate-y-0.5`} style={{ background: P.paper, borderColor: tone }}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl" style={{ background: tone }} aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <b className={`block text-lg ${SERIF}`}>{title}</b>
        <span className="block text-sm" style={{ color: P.muted }}>
          {text}
        </span>
      </span>
    </button>
  );
}

/** Rubik’s Clhub: learn the cube step by step, solve the day's mix at your own pace, or just turn it. */
export function Rubik() {
  const stage = useRef<StageApi>(null);
  const [mode, setMode] = useState<Mode>("home");
  const [phase, setPhase] = useState<Phase>("ready");
  const phaseRef = useRef<Phase>("ready");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [step, setStep] = useState(0);
  // Free play: once turned by hand and not solved, mixing or putting it back asks first.
  const started = useRef(false);
  const [asked, setAsked] = useState<"mix" | "reset" | null>(null);
  const [demo, setDemo] = useState<{ at: number; done: boolean }>({ at: -1, done: false });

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

  const showStep = useCallback((n: number) => {
    clearTimers();
    stage.current?.stop();
    stage.current?.set(demoOf(STEPS[n]!).start);
    setStep(n);
    setDemo({ at: -1, done: false });
  }, []);

  function enter(next: Mode) {
    started.current = false;
    setAsked(null);
    clearTimers();
    stage.current?.stop();
    stage.current?.set(solvedCube());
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
      stage.current?.play(moves, 650);
      moves.forEach((_, i) => later(() => setDemo({ at: i, done: false }), i * 650 + 20));
      later(() => setDemo({ at: -1, done: true }), moves.length * 650 + 100);
    }, 350);
  }

  // The day's cube: the same shuffle for everyone, played quickly.
  function mix() {
    clearTimers();
    setPhaseBoth("mixing");
    stage.current?.stop();
    stage.current?.set(solvedCube());
    const moves = scrambleOf(dailySeed(new Date()));
    stage.current?.play(moves, MIX_MS);
    later(() => setPhaseBoth("playing"), moves.length * MIX_MS + 300);
  }

  function restart(how: "mix" | "reset") {
    started.current = false;
    setAsked(null);
    stage.current?.stop();
    stage.current?.set(solvedCube());
    if (how === "mix") stage.current?.play(scrambleOf(Math.floor(Math.random() * 1e9)), MIX_MS);
  }

  const turn = useCallback(
    (face: Face, turns: 1 | -1) => {
      if (mode === "daily") {
        if (phaseRef.current !== "playing") return;
      } else if (mode !== "free") return;
      stage.current?.play([{ face, turns }], 190, true);
    },
    [mode],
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
  const title = mode === "learn" ? "Apprendre" : mode === "daily" ? "Le cube du jour" : mode === "free" ? "Jouer librement" : "";

  return (
    <div className="select-none">
      <div className="flex min-h-9 items-center justify-between gap-2 text-sm font-bold" style={{ color: P.muted }}>
        {mode === "home" ? (
          <span />
        ) : (
          <button type="button" onClick={() => enter("home")} className={`${ring} min-h-11 rounded-lg pr-3 hover:underline`} aria-label="Retour au menu de Rubik’s Clhub">
            ← {title}
          </button>
        )}
        {mode === "learn" && (
          <span>
            Étape {step + 1} sur {STEPS.length}
          </span>
        )}
      </div>
      <h1 className={`text-center text-3xl ${SERIF}`} style={{ color: P.sageInk }}>
        Rubik’s Clhub
      </h1>
      {mode === "learn" && (
        <div className="mt-2 flex justify-center gap-2" aria-hidden>
          {STEPS.map((_, i) => (
            <i key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: i < step ? P.sageD : i === step ? P.butterD : "#e4dccb" }} />
          ))}
        </div>
      )}

      <div className="relative mt-3 overflow-hidden rounded-[1.75rem] shadow-[0_12px_30px_-18px_rgba(90,70,40,.5)]" style={{ background: P.paper }}>
        <CubeStage
          ref={stage}
          label="Le cube"
          spin={mode === "home"}
          lightUp={mode === "learn" ? s.lit : null}
          onTurn={(cube: CubeState) => {
            started.current = !isSolved(cube);
            if (mode === "daily" && phaseRef.current === "playing" && isSolved(cube)) setPhaseBoth("done");
          }}
        />
        {mode === "daily" && phase === "done" && (
          <div className="absolute inset-0 grid place-items-center bg-[#fffaf0]/90 p-4 text-center">
            <div className="flex flex-col items-center gap-2">
              <p className={`text-3xl ${SERIF}`} style={{ color: P.sageInk }}>
                Résolu, bravo 🌿
              </p>
              <p className="text-sm" style={{ color: P.muted }}>
                Prends ton temps : rien ne se compte ici.
              </p>
              <div className="mt-1 flex gap-2">
                <button type="button" className={SAGE} onClick={mix}>
                  Remélanger
                </button>
                <button type="button" className={SKY} onClick={() => enter("home")}>
                  Retour
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {mode === "home" && (
        <div className="mt-4 grid gap-3">
          <Choice tone={P.sage} icon="🌿" title="Apprendre à son rythme" text="7 étapes pour le résoudre toi-même" onClick={() => enter("learn")} />
          <Choice tone={P.blush} icon="🌸" title="Le cube du jour" text="Le même mélange pour tout le club, sans compter le temps" onClick={() => enter("daily")} />
          <Choice tone={P.sky} icon="☁️" title="Jouer librement" text="Tourne-le comme tu veux" onClick={() => enter("free")} />
        </div>
      )}

      {mode === "learn" && (
        <div className="mt-4 flex flex-col items-center gap-2 text-center">
          <p className={`text-2xl ${SERIF}`} style={{ color: P.butterD }}>
            {s.title}
          </p>
          <p className="text-lg leading-snug">{s.goal}</p>
          <p className="text-[0.95rem] leading-snug [text-align:justify]" style={{ color: P.muted }}>
            {s.how}
          </p>
          <div className="flex flex-wrap justify-center gap-1.5" aria-label={`Mouvement : ${s.alg}`}>
            {stepMoves.map((m, i) => (
              <span key={i} className={`min-w-10 rounded-xl border-[1.5px] px-2 py-0.5 text-xl font-bold ${SERIF}`} style={demo.at === i ? { background: P.butter, borderColor: P.butterD, color: "#6b5416" } : { background: P.paper, borderColor: "#e4dccb" }}>
                {moveName(m)}
              </span>
            ))}
          </div>
          <p className="text-sm" style={{ color: P.muted }}>
            {s.effect}
          </p>
          <div className="mt-1 grid w-full grid-cols-3 gap-2">
            <button type="button" className={`${SKY} whitespace-nowrap px-1!`} disabled={step === 0} onClick={() => showStep(step - 1)}>
              ← Avant
            </button>
            <button type="button" className={`${BLUSH} whitespace-nowrap px-1!`} onClick={watch}>
              {demo.done ? "Revoir" : "Montre-moi"}
            </button>
            {lastStep ? (
              <button type="button" className={`${SAGE} whitespace-nowrap px-1!`} onClick={() => enter("daily")}>
                Le cube du jour
              </button>
            ) : (
              <button type="button" className={`${SAGE} whitespace-nowrap px-1!`} onClick={() => showStep(step + 1)}>
                Suite →
              </button>
            )}
          </div>
        </div>
      )}

      {mode === "daily" && phase !== "playing" && phase !== "done" && (
        <div className="mt-4 flex flex-col items-center gap-2 text-center">
          {phase === "ready" ? (
            <>
              <p className="text-base" style={{ color: P.muted }}>
                Le mélange du jour : le même pour tout le club, et aucun chrono.
              </p>
              <button type="button" className={BLUSH} onClick={mix}>
                Mélanger le cube
              </button>
            </>
          ) : (
            <p className="text-base font-bold" style={{ color: P.muted }}>
              Mélange en cours…
            </p>
          )}
        </div>
      )}

      {(mode === "daily" || mode === "free") && (mode === "free" || phase === "playing" || phase === "done") && (
        <div className="mt-4" onContextMenu={(e) => e.preventDefault()}>
          <div className="mx-auto grid max-w-[22rem] grid-cols-4 gap-2" role="group" aria-label="Quarts de tour">
            {FACES.flatMap(({ face, name }) => ([1, -1] as const).map((turns) => <TurnButton key={`${face}${turns}`} face={face} name={name} turns={turns} disabled={mode === "daily" && phase !== "playing"} onTurn={turn} />))}
          </div>
          {mode === "free" && asked && (
            <div role="group" aria-label="Abandonner ce cube" className="mx-auto mt-3 flex max-w-[22rem] flex-wrap justify-center gap-2">
              <p className="w-full text-center text-sm font-bold" style={{ color: P.muted }}>
                Ce que tu as tourné sera perdu.
              </p>
              <button type="button" className={BLUSH} onClick={() => restart(asked)}>
                {asked === "mix" ? "Oui, mélanger" : "Oui, remettre"}
              </button>
              <button type="button" className={SKY} onClick={() => setAsked(null)}>
                Continuer
              </button>
            </div>
          )}
          {mode === "free" && !asked && (
            <div className="mx-auto mt-3 flex max-w-[22rem] justify-center gap-2">
              <button type="button" className={BLUSH} onClick={() => (started.current ? setAsked("mix") : restart("mix"))}>
                Mélanger
              </button>
              <button type="button" className={SKY} onClick={() => (started.current ? setAsked("reset") : restart("reset"))}>
                Remettre
              </button>
            </div>
          )}
          <p className="mt-3 text-center text-sm" style={{ color: P.muted }}>
            Glisse sur le cube pour le tourner. Au clavier : U D L R F B, avec Maj pour l’autre sens.
          </p>
        </div>
      )}
      <svg viewBox="0 0 378 60" className="pointer-events-none mt-3 block w-full" aria-hidden>
        <Plant x={46} y={8} w={36} pot={P.butter} kind="monstera" s={0.7} />
        <Plant x={332} y={8} w={32} pot={P.lilac} kind="grass" s={0.7} />
      </svg>
    </div>
  );
}
