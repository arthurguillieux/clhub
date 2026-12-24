"use client";

import { useCallback, useSyncExternalStore } from "react";
import { FIRST, finishLevel, goLevel, parseLevels, serializeLevels, type Levels } from "@/modules/salon/domain/levels";

const listeners = new Set<() => void>();
const FIRST_RAW = serializeLevels(FIRST);

const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? FIRST_RAW;
  } catch {
    return FIRST_RAW;
  }
};

/** Where the player is in a numbered game, kept on this device only: the level they are on and the furthest they opened. */
export function useLevels(key: string) {
  const raw = useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => read(key),
    () => FIRST_RAW,
  );
  const levels = parseLevels(raw);
  const change = useCallback(
    (f: (l: Levels) => Levels) => {
      try {
        localStorage.setItem(key, serializeLevels(f(parseLevels(read(key)))));
      } catch {
        /* private mode: the progress just doesn't stick */
      }
      listeners.forEach((l) => l());
    },
    [key],
  );
  return {
    levels,
    go: (n: number) => change((l) => goLevel(l, n)),
    finish: (n: number) => change((l) => finishLevel(l, n)),
  };
}
