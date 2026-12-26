"use client";

/**
 * The club's clock: everyone's countdown strikes together, whatever each phone believes. The best of a few looks at the
 * server's is kept; without the network, the device's own will do.
 */
let ahead = 0;
let trust = Infinity;

export const clubNow = () => Date.now() + ahead;

export async function setClock(looks = 5): Promise<void> {
  for (let i = 0; i < looks; i++) {
    try {
      const left = Date.now();
      const { t } = (await (await fetch("/api/heure", { cache: "no-store" })).json()) as { t: number };
      const back = Date.now();
      const trip = back - left;
      if (trip >= trust) continue;
      trust = trip;
      const gap = t + trip / 2 - back;
      // Closer than what this look can tell: the device is right.
      ahead = Math.abs(gap) <= trip / 2 ? 0 : gap;
    } catch {
      return;
    }
  }
}
