"use client";

import { useSyncExternalStore } from "react";
import { onTold, sayAs } from "@/core/presence/link";
import { heardFrom, HIGHEST, LOWEST, MOST, type Heard, type Note, type Played } from "../domain/organ";
import type { Spot } from "../domain/spot";
import { AGORA_DOOR } from "../domain/square";

/**
 * The organ of the library on this page: what I play, sent to the others as I go; what they play, heard from where I stand
 * (domain/organ.ts). Its sound is only fetched once there is something to hear.
 */
type Sound = typeof import("../engine/organ");
let sound: Sound | null = null;
let fetching: Promise<Sound | null> | null = null;
export const loadSound = () =>
  (fetching ??= import("../engine/organ").then(
    (m) => {
      sound = m;
      m.listen(from(), 0);
      return m;
    },
    () => (fetching = null),
  ));

const MUTE = "clhub-orgue-muet";
const SILENT: Heard = [0, 0, 400];
let muted: boolean | null = null;
const isMuted = () => {
  if (muted !== null) return muted;
  try {
    return (muted = localStorage.getItem(MUTE) === "1");
  } catch {
    return (muted = false);
  }
};
let place: Heard | null = null;
/** At its keyboards, I hear what I play, whatever I chose for the others. */
let mine = false;
const from = () => (mine ? (place ?? SILENT) : isMuted() || !place ? SILENT : place);

/** What the page shows: who plays, null when they aren't shown; whether one hears it from here, and whether I cut the sound. */
export interface Playing {
  by: string | null;
  audible: boolean;
  muted: boolean;
}
let playing: Playing | null = null;
const readers = new Set<() => void>();
function show(by: string | null | undefined): void {
  const next = by === undefined ? null : { by, audible: !!place, muted: isMuted() };
  if (next?.by === playing?.by && next?.audible === playing?.audible && next?.muted === playing?.muted) return;
  playing = next;
  readers.forEach((f) => f());
}

/** I am there now; `out`: nothing is heard, wherever that is (the party, the tower). */
export function standAt(spot: Spot | null, out = false): void {
  place = out ? null : heardFrom(spot, AGORA_DOOR);
  sound?.listen(from());
  if (playing) show(playing.by);
}
export function muteOrgan(yes: boolean): void {
  muted = yes;
  try {
    localStorage.setItem(MUTE, yes ? "1" : "0");
  } catch {}
  sound?.listen(from());
  if (playing) show(playing.by);
}

/** What makes a pipe glow, when one is in front of it. */
let glow: (note: number, on: boolean) => void = () => {};
/** A key let go that never reached me: no note lasts longer. */
const LONGEST_MS = 15_000;
/** So long after the last note, the pipes fall asleep. */
const ASLEEP_MS = 9000;
const held = new Map<number, ReturnType<typeof setTimeout>>();
const lit = new Set<number>();
function shine(n: number, on: boolean): void {
  if (on) lit.add(n);
  else lit.delete(n);
  glow(n, on);
}
const waiting = new Set<ReturnType<typeof setTimeout>>();
let asleep: ReturnType<typeof setTimeout> | undefined;
/** Between the clock of the sound and mine, in seconds: read once for a whole tune, since it moves by leaps. */
let gap: number | null = null;
/** `due`: when, for clock(); now without it. The sound is told at once, its own clock keeps the time; only the light waits here. */
function sounds(n: number, on: boolean, stops: number, due?: number): void {
  const after = due === undefined ? 0 : Math.max(0, due - clock());
  clearTimeout(held.get(n));
  held.delete(n);
  if (due !== undefined && sound?.running()) gap ??= sound.time() - clock() / 1000;
  const at = due !== undefined && gap !== null ? gap + due / 1000 : 0;
  if (on) {
    held.set(n, setTimeout(() => sounds(n, false, stops), LONGEST_MS + after));
    if (mine || (place && !isMuted())) {
      if (mine) sound?.wake(false);
      sound?.press(n, stops, at);
    }
  } else sound?.release(n, at);
  if (after) {
    const timer = setTimeout(() => (waiting.delete(timer), shine(n, on)), after);
    waiting.add(timer);
  } else shine(n, on);
  clearTimeout(asleep);
  asleep = setTimeout(() => !held.size && sound?.rest(), ASLEEP_MS + after);
}

// ───────── The others ─────────

/** Kept back, so that their notes keep their rhythm however they travel: between two phones, some take a second more than others. */
const LATE_MS = 1400;
/** So long after their last note, they have stopped playing. */
const GONE_MS = 5000;
/** When their first note was, for this page's clock. */
let begun = 0;
let last: string | null | undefined;
let over: ReturnType<typeof setTimeout> | undefined;
function hush(): void {
  last = undefined;
  gap = null;
  waiting.forEach(clearTimeout);
  waiting.clear();
  held.forEach(clearTimeout);
  held.clear();
  sound?.quiet();
  lit.forEach((n) => shine(n, false));
}
/** The sound, ready to play for me. Its clock stands still until the page has been touched: what would wait for it would come all at once. */
async function awake(): Promise<void> {
  if (!sound) await loadSound();
  if (!place || isMuted()) return;
  sound?.wake(true);
  for (let i = 0; i < 8 && sound && !sound.running(); i++) await new Promise((done) => setTimeout(done, 60));
}
/** One after the other: a note let go is never heard of before it was struck. */
let turn: Promise<void> = Promise.resolve();
async function hear({ by, stops, notes }: Played): Promise<void> {
  if (mine || document.hidden) return;
  await awake();
  // Out of sight, a page counts its time too badly to keep a tune.
  if (mine || document.hidden) return;
  const now = performance.now(),
    due = begun + notes[0]![0];
  if (last !== by || due < now - 60 || due > now + 4000) [begun, gap] = [now + LATE_MS - notes[0]![0], null];
  last = by;
  show(by);
  clearTimeout(over);
  over = setTimeout(() => {
    last = undefined;
    show(undefined);
  }, GONE_MS);
  // Not a single one while its clock stands still, but those that are let go.
  for (const [at, n, on] of notes) if (!on || !sound || !place || isMuted() || sound.running()) sounds(n, !!on, stops, begun + at);
}
const away = () => document.hidden && !mine && hush();
/** Hears the organ until what is returned is called. */
export function hearOrgan(light: typeof glow): () => void {
  glow = light;
  const stop = onTold<Played>("orgue", (p) => void (turn = turn.then(() => hear(p)).catch(() => {})));
  document.addEventListener("visibilitychange", away);
  return () => {
    stop();
    document.removeEventListener("visibilitychange", away);
    glow = () => {};
    clearTimeout(over);
    hush();
    last = undefined;
    show(undefined);
    sound?.rest();
  };
}
export const usePlaying = () =>
  useSyncExternalStore(
    (f) => {
      readers.add(f);
      return () => readers.delete(f);
    },
    () => playing,
    () => null,
  );

// ───────── Me ─────────

const EVERY_MS = 120;
let sat = 0;
let told = true;
let queue: Note[] = [];
let stopsNow = 0;
let sending = false;
async function send(): Promise<void> {
  if (sending) return;
  sending = true;
  while (queue.length) {
    await new Promise((done) => setTimeout(done, EVERY_MS));
    const notes = queue.slice(0, MOST);
    queue = queue.slice(MOST);
    // One after the other: a note let go never gets there before it was struck.
    await sayAs("/api/village/orgue", { stops: stopsNow, notes });
  }
  sending = false;
}
/** I sit down. `aloud`: the others hear me. */
export function sitDown(aloud: boolean): void {
  hush();
  mine = true;
  told = aloud;
  sat = performance.now();
  queue = [];
  show(undefined);
  void loadSound().then((m) => {
    m?.wake(false);
    m?.listen(from());
  });
}
export function getUp(): void {
  if (!mine) return;
  for (const n of [...held.keys()]) strike(n, false, stopsNow);
  mine = false;
  sound?.listen(from());
}
/** What the notes are dated with. */
export const clock = () => performance.now();
/** `at`: when it was due, for a piece that plays by itself: the others hear it in time, however busy this page is. */
export function strike(n: number, on: boolean, stops: number, at = clock()): void {
  if (n < LOWEST || n > HIGHEST || on === held.has(n)) return;
  stopsNow = stops;
  sounds(n, on, stops);
  if (!told) return;
  queue.push([Math.max(0, Math.round(at - sat)), n, on ? 1 : 0]);
  void send();
}
