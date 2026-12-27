"use client";

import { useSyncExternalStore } from "react";
import type { Climb } from "../data/climbs";
import { begin, readRun, type HeroKey, type Run } from "../domain/tower";

/** My climb of the tower, on this device and at the club: each move is kept here at once, each floor there. */
interface Kept {
  me: string;
  run: Run;
  /** The club doesn't have it yet. */
  late: boolean;
}
export interface TowerState {
  run: Run | null;
  day: string;
  today: Climb[];
  best: Climb[];
}
const KEY = "clhub-tour";
let state: TowerState | null = null;
let failed = false;
let who = "";
const ears = new Set<() => void>();
const tell = () => ears.forEach((f) => f());
const listen = (f: () => void) => {
  ears.add(f);
  return () => void ears.delete(f);
};
export const useTowerState = () => useSyncExternalStore(listen, () => state, () => null);
export const useTowerFailed = () => useSyncExternalStore(listen, () => failed, () => false);

function kept(): Kept | null {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
    const run = readRun(k?.run);
    return k && run && k.me === who ? { me: k.me, run, late: !!k.late } : null;
  } catch {
    return null; // no storage: the club has its last floor
  }
}
function keep(run: Run | null, late: boolean) {
  try {
    if (run) localStorage.setItem(KEY, JSON.stringify({ me: who, run, late } satisfies Kept));
    else localStorage.removeItem(KEY);
  } catch {}
}
type Board = Pick<TowerState, "day" | "today" | "best">;
/** To the club. What couldn't go goes with the next one, or at the next visit. */
async function send(run: Run | null): Promise<Board | null> {
  const res = await fetch("/api/village/tour", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ run }), keepalive: true });
  if (!res.ok) throw new Error(String(res.status));
  // Played on meanwhile: that one is still to go.
  if (!run) keep(null, false);
  else if (state?.run === run) keep(run.phase === "over" ? null : run, false);
  return res.status === 200 ? ((await res.json()) as Board) : null;
}
export async function loadTower(me: string): Promise<void> {
  who = me;
  failed = false;
  tell();
  try {
    const mine = kept();
    // Ended while there was no network: it is counted before the board is read.
    if (mine?.late && mine.run.phase === "over") await send(mine.run).then(() => keep(null, false));
    const res = await fetch("/api/village/tour", { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    const club = (await res.json()) as TowerState;
    state = { ...club, run: mine?.late && mine.run.phase !== "over" ? mine.run : readRun(club.run) };
  } catch {
    const mine = kept();
    // Without the club one can still climb.
    if (mine) state = { run: mine.run, day: "", today: [], best: [], ...(state && { day: state.day, today: state.today, best: state.best }) };
    else failed = !state;
  }
  tell();
}
/** Where I am now. `floor`: a good moment to tell the club. */
export function setRun(run: Run, floor: boolean): void {
  if (state) state = { ...state, run };
  keep(run, true);
  tell();
  if (floor)
    send(run).then(
      (board) => {
        if (!board || !state) return;
        state = { ...state, day: board.day, today: board.today, best: board.best };
        tell();
      },
      () => {},
    );
}
export function startRun(hero: HeroKey, day: string | null): Run {
  const { run } = begin(hero, day);
  setRun(run, true);
  return run;
}
/** The climb that has ended is put away. */
export function putAway(): void {
  if (state?.run?.phase !== "over") return;
  state = { ...state, run: null };
  tell();
}
/** Leaving: the club is told where I am. */
export function leaveRun(): void {
  const mine = state?.run;
  if (mine && kept()?.late) send(mine).catch(() => {});
}
