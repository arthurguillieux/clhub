"use client";

import { useSyncExternalStore } from "react";
import type { Here } from "./registry";

/** What this page knows of who is here, shared by the header, the home page and the window. */
export interface PresenceState {
  /** null until the first answer. */
  others: Here[] | null;
  shown: boolean;
  /** Notifications not read yet, for the bell; null until the first answer. */
  unread: number | null;
  open: boolean;
}

const EMPTY: PresenceState = { others: null, shown: true, unread: null, open: false };
let state = EMPTY;
const listeners = new Set<() => void>();

export function setPresence(next: Partial<PresenceState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Says where we are, and learns who else is here. False when there is no account behind this page: no use asking again. */
export async function beatNow(): Promise<boolean> {
  try {
    const res = await fetch("/api/presence", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: window.location.pathname }), cache: "no-store" });
    if (res.status === 204) return false;
    if (res.ok) setPresence((await res.json()) as Pick<PresenceState, "others" | "shown" | "unread">);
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
