"use client";

import { useSyncExternalStore } from "react";
import type { Here } from "./registry";
import type { Wave } from "./waves";

/** What this page knows of who is here, shared by the header, the home page and the window. */
export interface PresenceState {
  /** null until the first answer. */
  others: Here[] | null;
  shown: boolean;
  /** Notifications not read yet, for the bell; null until the first answer. */
  unread: number | null;
  open: boolean;
  /** Those who waved at me, the first one being shown (modules/village/ui/WaveBubble.tsx). */
  waves: Wave[];
}

const EMPTY: PresenceState = { others: null, shown: true, unread: null, open: false, waves: [] };
let state = EMPTY;
const listeners = new Set<() => void>();

export function setPresence(next: Partial<PresenceState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Told by the club itself, between two signs of life. */
export function setOthers(others: Here[]) {
  if (JSON.stringify(others) !== JSON.stringify(state.others)) setPresence({ others });
}

/** Is there something on this page to show a wave? Otherwise it stays on the server, then goes to the bell. */
let hearing = 0;
export function hearWaves() {
  hearing++;
  return () => {
    hearing--;
  };
}
/** Something said to me that this page has learnt by itself. */
export const hearFrom = (wave: Wave) => setPresence({ waves: [...state.waves, wave] });
export const waveSeen = (id: string) => setPresence({ waves: state.waves.filter((w) => w.id !== id) });
/** Just after waving: asks a little more often for a minute, for the answer not to be long in coming. */
let hurry: ReturnType<typeof setInterval> | undefined;
export function awaitAnswer() {
  clearInterval(hurry);
  let left = 12;
  hurry = setInterval(() => {
    if (document.visibilityState === "visible") void beatNow();
    if (--left <= 0) clearInterval(hurry);
  }, 5000);
}

/** Where in the page, when its address doesn't say: « /village/maison ». Null: the address is enough. */
let within: string | null = null;
export function beThere(path: string | null) {
  if (within === path) return;
  within = path;
  if (path) void beatNow();
}

type Answer = Pick<PresenceState, "others" | "shown" | "unread" | "waves">;
/** Says where we are, and learns who else is here. False when there is no account behind this page: no use asking again. */
export async function beatNow(): Promise<boolean> {
  try {
    const res = await fetch("/api/presence", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: within ?? window.location.pathname, hears: hearing > 0 }), cache: "no-store" });
    if (res.status === 204) return false;
    if (res.ok) {
      const { waves, ...now } = (await res.json()) as Answer;
      // Nothing new: nothing is drawn again, whatever is being played.
      const { others, shown, unread } = state;
      if (waves.length || JSON.stringify(now) !== JSON.stringify({ others, shown, unread })) setPresence({ ...now, ...(waves.length ? { waves: [...state.waves, ...waves] } : {}) });
    }
  } catch {
    // offline or restarting: the next beat will tell
  }
  return true;
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};
export const usePresence = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
