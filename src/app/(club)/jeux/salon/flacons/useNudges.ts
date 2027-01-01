"use client";

import { useSyncExternalStore } from "react";
import { NUDGES, nudgesUsed, withNudges } from "@/modules/salon/domain/flacons";

const KEY = "salon-flacons-pouce-v1";
const listeners = new Set<() => void>();
/** Where nothing can be kept (private mode), they are counted as long as the page is there. */
let kept: string | null = null;
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return kept;
  }
};
const listen = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

/** The nudges left on a level, kept on this device: starting the level over brings them back, as finishing it does; leaving the page doesn't. */
export function useNudges(level: number) {
  const used = nudgesUsed(useSyncExternalStore(listen, read, () => null), level);
  const keep = (n: number) => {
    kept = withNudges(read(), level, n);
    try {
      localStorage.setItem(KEY, kept);
    } catch {}
    listeners.forEach((f) => f());
  };
  return { left: NUDGES - used, spend: () => keep(used + 1), giveBack: () => void (used && keep(0)) };
}
