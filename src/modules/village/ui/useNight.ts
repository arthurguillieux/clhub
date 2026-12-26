"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { isParty, newYearNear } from "../domain/midnight";
import { clubNow, setClock } from "./clock";

/** Tonight's midnight, while the doors of the party are open (23:30 to 0:30); null the rest of the year. */
export function useTonight(): { zero: number; year: number } | null {
  const [night, setNight] = useState<{ zero: number; year: number } | null>(null);
  useEffect(() => {
    let set = false;
    const look = () => {
      const { at, year } = newYearNear(clubNow());
      const left = at - clubNow();
      // The clock is put right a little before, once.
      if (!set && left < 40 * 60_000 && left > 0) {
        set = true;
        void setClock();
      }
      setNight((was) => (isParty(left) ? (was?.zero === at ? was : { zero: at, year }) : null));
    };
    look();
    const timer = setInterval(look, 1000);
    return () => clearInterval(timer);
  }, []);
  return night;
}

/** The screen stays on while `on`. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const hold = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then(
        (l) => (over ? void l.release() : (lock = l)),
        () => {}, // battery saver: the screen will do as usual
      );
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [on]);
}

/** The confetti others throw from their phone, seen here within `every` ms. Without the network, simply none. */
export function useConfetti(on: boolean, every: number, onThrow: (by: string) => void) {
  const fall = useEffectEvent(onThrow);
  useEffect(() => {
    if (!on) return;
    let since = -1;
    let timer: ReturnType<typeof setTimeout>;
    let over = false;
    const look = async () => {
      try {
        const res = await fetch(`/api/village/fete?depuis=${Math.max(0, since)}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
        const { n, by } = (await res.json()) as { n: number; by: string[] };
        // What was thrown before I came is on the floor already.
        if (since >= 0 && !over) by.forEach((id, i) => setTimeout(() => fall(id), i * 120));
        since = n;
      } catch {}
      if (!over) timer = setTimeout(look, every);
    };
    void look();
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, [on, every]);
}
export const throwMine = () => void fetch("/api/village/fete", { method: "POST" }).catch(() => {});
