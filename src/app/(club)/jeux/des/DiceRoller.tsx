"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { recordNaturalOneAction, recordNaturalTwentyAction } from "@/core/easterEggs/actions";
import { freshLabels, restingLayout, shapeOf, simulate, withTop, type DieKind, type Tray } from "@/modules/jeux/domain/dice3d";
import { DICE_COLORS, DiceTray, primeDiceSound, type DiceColorId, type TrayScene } from "./DiceTray";

const DIE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"] as const;
type DieType = (typeof DIE_TYPES)[number];
const DIE_SIDES: Record<DieType, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20, d100: 100 };

const MIN_COUNT = 1;
const MAX_COUNT = 8;
// A d100 is two dice: four of them already fill the tray.
const maxFor = (type: DieType) => (type === "d100" ? 4 : MAX_COUNT);
const WIDE: Tray = { w: 12, h: 7.4 };
const NARROW: Tray = { w: 9, h: 8.2 };

/** The physical dice for a throw: the d100 is a tens d10 and a units d10, as at the table. */
const kindsFor = (type: DieType, count: number): DieKind[] =>
  Array.from({ length: count }, () => (type === "d100" ? (["d10-tens", "d10-units"] as DieKind[]) : [type as DieKind])).flat();

/** The number that must land on top of each physical die for these results. */
function wantedLabels(type: DieType, values: number[]): number[] {
  if (type === "d100") return values.flatMap((v) => (v === 100 ? [0, 0] : [Math.floor(v / 10), v % 10]));
  if (type === "d10") return values.map((v) => (v === 10 ? 0 : v));
  return values;
}

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return allowed.includes(v as T) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}
function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // A private window: the choice only lasts for this visit.
  }
}

function idleScene(type: DieType, count: number, tray: Tray, key: number): TrayScene {
  const kinds = kindsFor(type, count);
  return {
    key,
    dice: kinds.map((kind) => ({ kind, labels: freshLabels(kind) })),
    frames: [restingLayout(kinds.map(shapeOf), tray, randomSeed())],
    hits: [],
    animate: false,
    glow: kinds.map(() => false),
  };
}

/**
 * Real dice in a felt tray: the result is drawn fairly, the throw is played out by `simulate`, and the
 * dice carry their result on the face that lands on top.
 */
export function DiceRoller() {
  const [dieType, setDieType] = useState<DieType>("d6");
  const [count, setCount] = useState(2);
  const [color, setColor] = useState<DiceColorId>("ivoire");
  const [sound, setSound] = useState(true);
  const [tray, setTray] = useState<Tray | null>(null);
  const [scene, setScene] = useState<TrayScene | null>(null);
  const [values, setValues] = useState<number[]>([]);
  const [rolling, setRolling] = useState(false);
  const [settled, setSettled] = useState(false);
  const keyRef = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const settledFor = useRef<{ type: DieType; values: number[] } | null>(null);

  // The colour and the sound are remembered on this device.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- read once from this device's storage */
    setColor(readStored("clhub-dice-color", Object.keys(DICE_COLORS) as DiceColorId[], "ivoire"));
    setSound(readStored("clhub-dice-sound", ["on", "off"] as const, "on") === "on");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // A wide tray on a computer, a squarer one on a phone.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => setTray((t) => (box.clientWidth < 520 ? NARROW : WIDE) === t ? t : box.clientWidth < 520 ? NARROW : WIDE);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // The dice lying in the tray, waiting: after a change of type, number or tray.
  useEffect(() => {
    if (!tray) return;
    // The tray's size is only known once measured.
    setScene(idleScene(dieType, count, tray, ++keyRef.current));
    setValues([]);
    setSettled(false);
    setRolling(false);
    settledFor.current = null;
  }, [dieType, count, tray]);

  function roll() {
    if (rolling || !tray) return;
    if (sound) primeDiceSound();
    const sides = DIE_SIDES[dieType];
    const results = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
    const kinds = kindsFor(dieType, count);
    const thrown = simulate(kinds.map(shapeOf), tray, randomSeed());
    const wanted = wantedLabels(dieType, results);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    settledFor.current = { type: dieType, values: results };
    setValues(results);
    setSettled(false);
    setRolling(true);
    setScene({
      key: ++keyRef.current,
      dice: kinds.map((kind, i) => ({ kind, labels: withTop(shapeOf(kind), freshLabels(kind), thrown.tops[i]!, wanted[i]!) })),
      frames: thrown.frames,
      hits: thrown.hits,
      animate: !reduced,
      glow: kinds.map((_, i) => dieType === "d20" && results[i] === 20),
    });
  }

  const onSettled = useCallback(() => {
    const done = settledFor.current;
    if (!done) return;
    settledFor.current = null;
    setRolling(false);
    setSettled(true);
    if (done.type === "d20") {
      if (done.values.includes(20)) recordNaturalTwentyAction().catch(() => {});
      if (done.values.includes(1)) recordNaturalOneAction().catch(() => {});
    }
  }, []);

  const total = values.reduce((sum, v) => sum + v, 0);
  const chip = (on: boolean) =>
    `rounded-md border px-3 py-1.5 text-sm font-semibold disabled:opacity-60 ${on ? "border-primary bg-primary text-primary-ink glow-box-primary" : "border-line bg-surface text-ink hover:bg-surface-raised"}`;
  const stepper =
    "flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-lg font-bold text-ink hover:bg-surface-raised disabled:opacity-40";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted">Type de dé</p>
        <div className="flex flex-wrap gap-2">
          {DIE_TYPES.map((type) => (
            <button key={type} type="button" onClick={() => {
                setDieType(type);
                setCount((c) => Math.min(c, maxFor(type)));
              }} aria-pressed={dieType === type} disabled={rolling} className={chip(dieType === type)}>
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="flex items-center gap-4">
          <p className="text-sm font-medium text-muted">Nombre de dés</p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setCount((c) => Math.max(MIN_COUNT, c - 1))} disabled={rolling || count <= MIN_COUNT} aria-label="Moins de dés" className={stepper}>
              −
            </button>
            <span className="w-4 text-center font-semibold tabular-nums text-ink">{count}</span>
            <button type="button" onClick={() => setCount((c) => Math.min(maxFor(dieType), c + 1))} disabled={rolling || count >= maxFor(dieType)} aria-label="Plus de dés" className={stepper}>
              +
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium text-muted">Couleur</p>
          <div className="flex gap-2">
            {(Object.keys(DICE_COLORS) as DiceColorId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`Dés ${DICE_COLORS[id].name.toLowerCase()}`}
                title={DICE_COLORS[id].name}
                aria-pressed={color === id}
                onClick={() => {
                  setColor(id);
                  store("clhub-dice-color", id);
                }}
                className={`flex h-10 w-10 items-center justify-center rounded-lg border-2 font-display text-sm font-extrabold ${color === id ? "border-primary glow-box-primary" : "border-line"}`}
                style={{ background: DICE_COLORS[id].body, color: DICE_COLORS[id].ink }}
              >
                6
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={boxRef} className="flex flex-col gap-3">
        {scene && tray && (
          <button
            type="button"
            onClick={roll}
            disabled={rolling}
            aria-label="Lancer les dés"
            className="w-full cursor-pointer rounded-card focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:cursor-default"
          >
            <DiceTray
              scene={scene}
              tray={tray}
              color={DICE_COLORS[color]}
              sound={sound}
              label={settled ? `Résultat : ${values.join(", ")}` : "Le bac à dés"}
              onSettled={onSettled}
            />
          </button>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="accent" onClick={roll} disabled={rolling || !tray} className="min-h-11 px-6">
            {rolling ? "Les dés roulent…" : "🎲 Lancer"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setSound(!sound);
              store("clhub-dice-sound", sound ? "off" : "on");
            }}
            aria-pressed={sound}
            className="min-h-11 rounded-md px-3 text-sm font-medium text-muted hover:text-ink"
          >
            {sound ? "🔊 Son" : "🔇 Sans son"}
          </button>
          {!settled && !rolling && <p className="text-sm text-muted">ou touche le bac</p>}
        </div>
      </div>

      {settled && values.length > 0 && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            {values.map((v, i) => {
              const crit = dieType === "d20" && v === 20;
              const fumble = dieType === "d20" && v === 1;
              return (
                <span
                  key={i}
                  className={`min-w-11 rounded-md border px-3 py-1.5 text-center font-display text-xl font-extrabold tabular-nums ${
                    crit ? "glow-box-accent border-accent text-accent" : fumble ? "border-line-soft text-muted" : "border-line bg-surface text-ink"
                  }`}
                >
                  {v}
                </span>
              );
            })}
            {count > 1 && (
              <p className="ml-2 text-sm text-muted">
                Total : <span className="font-display text-xl font-extrabold tabular-nums text-ink">{total}</span>
              </p>
            )}
          </div>
          {dieType === "d20" && values.includes(20) && <p className="glow-text-accent text-sm font-semibold text-accent">Critique !</p>}
          {dieType === "d20" && values.includes(1) && <p className="text-sm font-semibold text-muted">Échec critique... ça arrive.</p>}
        </div>
      )}
    </div>
  );
}
