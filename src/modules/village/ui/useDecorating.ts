"use client";

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { toast } from "@/core/ui/components/Toaster";
import { addRoom, copyPiece, moveHouse, movePiece, nameOfPiece, removePiece, setWalls, turnHouse, turnPiece, type Change, type Where } from "../domain/edit";
import { choicesOf, furniture } from "../domain/catalog";
import { FINE, type House, type Line } from "../domain/house";
import { gateOf, lotOf } from "../domain/lots";
import { paintFloor, paintWalls, type Face } from "../domain/paint";
import { touchPane } from "../domain/panes";
import { heldAbove, onStorey, upstairs } from "../domain/storey";
import type { VillageHome } from "../types";
import { changeHouse, onCrossed, saveHouseNow, villageNow, type loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;
type Cell = [number, number];
const NO_ROOM = "Pas la place ici.";

/** « yard:3 », « it:5 », « room:1 »: its number. */
export const numberOf = (tag: string | null) => Number(tag?.split(":")[1] ?? -1);
const isPiece = (tag: string | null): tag is string => !!tag && /^(yard|it):/.test(tag);

/** What the finger does on the walls or the floor inside: paints them, a whole room at a time or not, in which colour; or puts the windows where they go. */
export interface Brush {
  what: "floor" | "walls" | "windows";
  whole: boolean;
  color: number;
}

/** What the tray shows of the chosen piece: its styles, its colours. */
export type Tool = "style" | "color" | null;

export interface Decorating {
  where: Where | null;
  /** Inside, on the floor above. */
  up: boolean;
  /** Goes and decorates the other floor. */
  climb: (up: boolean) => void;
  /** What was just asked would leave the floor above without a staircase: how many pieces would be put away, and whether to go on. */
  warning: number;
  answer: (yes: boolean) => void;
  sel: string | null;
  tool: Tool;
  setTool: (tool: Tool) => void;
  /** One is choosing where to add a room. */
  growing: boolean;
  grow: (yes: boolean) => void;
  /** Building walls inside: a finger draws them. */
  wall: (yes: boolean) => void;
  /** Painting inside: a finger paints with this; null: no more. */
  brush: (b: Brush | null) => void;
  /** What is moved in the garden follows the cells of the grid; otherwise it goes anywhere. */
  grid: boolean;
  setGrid: (yes: boolean) => void;
  /** How far a step goes in the garden. */
  step: number;
  /** One step, as seen on the picture. */
  nudge: (way: "r" | "l" | "u" | "d") => void;
  copy: () => void;
  /** Something can be undone. */
  undoable: boolean;
  gate: Cell;
  start: (where: Where) => void;
  stop: () => void;
  select: (tag: string | null) => void;
  /** Shows a change, keeps it, and remembers what was there before. False when there was none. */
  apply: (make: (house: House) => Change | null, why?: string) => Change | null;
  /** The same, on both floors at once. */
  applyWhole: (make: (house: House) => Change | null, why?: string) => Change | null;
  undo: () => void;
  turn: (way?: 1 | -1) => void;
  remove: () => void;
  /** For the engine: ui/Stage.tsx. */
  listeners: { onLift: (tag: string) => void; onSelect: (tag: string | null) => void; onDrop: (tag: string, x: number, y: number) => void; onNudge: (dx: number, dy: number) => void; onRoom: (x: number, y: number) => void; onWalls: (lines: Line[], up: boolean) => void; onPaint: (spots: Cell[] | Face[]) => void };
}

/** Decorating my home, inside and outside: what is chosen, each gesture, and the way back. */
export function useDecorating(engine: RefObject<Engine | null>, mine: VillageHome | null): Decorating {
  const [where, setWhere] = useState<Where | null>(null);
  const [above, setAbove] = useState(false);
  const [sweeping, setSweeping] = useState<Change | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>(null);
  const [growing, setGrowing] = useState(false);
  const [grid, setGrid] = useState(true);
  const step = grid ? 1 : FINE;
  const [past, setPast] = useState<House[]>([]);
  const gate = gateOf(lotOf(mine?.plot ?? null));
  const id = mine?.id;
  // Two arrows can be pressed before the page is drawn again: always the house as it is now.
  const whole = () => villageNow()?.homes.find((h) => h.id === id)?.house;
  // Someone else at home may have taken the staircase away.
  const up = above && where === "in" && !!mine && !!upstairs(mine.house);
  /** The floor one decorates. */
  const house = () => {
    const h = whole();
    return (h && up && upstairs(h)) || h;
  };

  const grow = (yes: boolean) => {
    if (yes) select(null);
    setGrowing(yes);
    engine.current?.setGrowing(yes);
  };
  const wall = (yes: boolean) => {
    if (yes) select(null);
    engine.current?.setWalling(yes);
  };
  const held = useRef<Brush | null>(null);
  const brush = (b: Brush | null) => {
    if (b && sel) select(null);
    held.current = b;
    engine.current?.setPaint(b);
  };
  const select = (tag: string | null) => {
    setSel(tag);
    setTool(null);
    engine.current?.select(tag);
  };
  const apply: Decorating["apply"] = (make, why) => applyWhole(onStorey(up, make), why);
  const applyWhole: Decorating["apply"] = (make, why = NO_ROOM) => {
    const before = whole();
    const change = before && id ? make(before) : null;
    if (!change || !id) {
      toast(why);
      engine.current?.putBack();
      return null;
    }
    if (change.house !== before && heldAbove(before!) && !upstairs(change.house)) {
      setSweeping(change);
      engine.current?.putBack();
      return null;
    }
    keep(change);
    return change;
  };
  const keep = (change: Change) => {
    const before = whole();
    if (before && id && change.house !== before) {
      setPast((p) => [...p.slice(-59), before]);
      changeHouse(id, change.house);
    }
    if (change.note) toast(change.note);
  };
  const answer = (yes: boolean) => {
    if (yes && sweeping) {
      select(null);
      keep(sweeping);
    }
    setSweeping(null);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last || !id) return;
    setPast(past.slice(0, -1));
    changeHouse(id, last);
    // The numbers may stand for something else now.
    if (sel !== "house") select(null);
  };
  const turn = (way: 1 | -1 = 1) => {
    if (sel === "house") apply((h) => turnHouse(h, gate), "La maison n'a pas la place de tourner ici.");
    else if (where && isPiece(sel)) apply((h) => turnPiece(h, where, numberOf(sel), gate, way, step), "Pas la place de tourner.");
  };
  const remove = () => {
    if (!where || !isPiece(sel)) return;
    const n = numberOf(sel);
    const o = house()?.[where === "in" ? "items" : "yard"][n];
    select(null);
    if (o && apply((h) => removePiece(h, where, n))) toast(`${nameOfPiece(where, o.k)} : retiré. « Annuler » le remet.`);
  };
  const copy = () => {
    if (!where || !isPiece(sel)) return;
    const done = apply((h) => copyPiece(h, where, numberOf(sel), gate, step), "Il n'y a plus de place pour un autre.");
    if (done) select(`${where === "in" ? "it" : "yard"}:${done.at}`);
  };
  const start = (w: Where, floor?: boolean) => {
    // Where one is, unless another floor is asked for.
    const on = w === "in" && (floor ?? (!!engine.current?.isUp() && !!mine && !!upstairs(mine.house)));
    engine.current?.setGrid(grid);
    engine.current?.setEdit(w, on);
    setWhere(w);
    setAbove(on);
    setSweeping(null);
    setSel(null);
    setTool(null);
    setGrowing(false);
  };
  const stop = () => {
    if (where) engine.current?.setEdit(null);
    setWhere(null);
    setSel(null);
    setGrowing(false);
    setSweeping(null);
    setPast([]);
    void saveHouseNow();
  };

  const move = (tag: string, to: Cell) => apply((h) => (tag === "house" ? moveHouse(h, to, gate) : movePiece(h, where!, numberOf(tag), to, gate, step)));
  const listeners: Decorating["listeners"] = {
    onLift: (tag) => start(tag.startsWith("it:") ? "in" : "out"),
    // Touched on the picture: what can be chosen for it comes up at once.
    onSelect: (tag) => {
      setSel(tag);
      const o = where && isPiece(tag) ? house()?.[where === "in" ? "items" : "yard"][numberOf(tag)] : undefined;
      const can = o && choicesOf(where!, o);
      setTool(!o ? null : where === "in" && furniture(o.k)?.sty ? "style" : can!.c || can!.t || can!.b ? "color" : null);
    },
    onDrop: (tag, x, y) => move(tag, [x, y]),
    onNudge: (dx, dy) => {
      const h = house();
      if (!h || !sel || !where) return;
      if (sel === "house") return void move(sel, [h.hx + dx, h.hy + dy]);
      const o = h[where === "in" ? "items" : "yard"][numberOf(sel)];
      const by = where === "in" ? 1 : step;
      if (o) move(sel, [o.x + dx * by, o.y + dy * by]);
    },
    onRoom: (x, y) => {
      const done = apply((h) => addRoom(h, x, y, gate), "La maison ne tiendrait plus sur le terrain.");
      if (!done) return;
      grow(false);
      select("room:" + done.at);
    },
    onWalls: (lines, up) => void apply((h) => setWalls(h, lines, up)),
    // Already that colour: nothing to do, and nothing to say.
    onPaint: (spots) => {
      const b = held.current;
      if (b?.what === "windows") return void apply((h) => touchPane(h, spots.at(-1) as Face), "Touche un mur qui donne dehors.");
      if (b) apply((h) => ({ house: b.what === "floor" ? paintFloor(h, spots as Cell[], b.color) : paintWalls(h, spots as Face[], b.color) }));
    },
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest?.("input, textarea, select, dialog")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      return undo();
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") return growing ? grow(false) : sel && sel !== "house" ? select(null) : stop();
    if (e.key.toLowerCase() === "r") return turn(e.shiftKey ? -1 : 1);
    if (e.key === "Delete" || e.key === "Backspace") return remove();
  });
  useEffect(() => {
    if (!where) return;
    const key = (e: KeyboardEvent) => onKey(e);
    const away = () => document.hidden && void saveHouseNow();
    addEventListener("keydown", key);
    document.addEventListener("visibilitychange", away);
    return () => {
      removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", away);
      void saveHouseNow();
    };
  }, [where]);

  // Someone else's changes came in: what was chosen may be something else now, and going back would undo theirs.
  const crossed = useEffectEvent(() => {
    if (sel !== "house") select(null);
    setPast([]);
  });
  useEffect(() => onCrossed(() => crossed()), []);

  const chooseGrid = (yes: boolean) => {
    setGrid(yes);
    engine.current?.setGrid(yes);
  };
  const nudge: Decorating["nudge"] = (way) => engine.current?.nudge(way);

  return { where, up, climb: (yes) => start("in", yes), warning: sweeping ? heldAbove(whole()!) : 0, answer, sel, tool, setTool, growing, grow, wall, brush, grid, setGrid: chooseGrid, step, nudge, copy, undoable: past.length > 0, gate, start, stop, select, apply, applyWhole, undo, turn, remove, listeners };
}
