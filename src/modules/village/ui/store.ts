"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useDecor } from "@/core/decor/DecorProvider";
import { usePresence } from "@/core/presence/store";
import { seasonOf } from "../domain/season";
import type { VillageData, VillageWorld } from "../types";

/** The village's data, asked for once and shared by the band and the page; asked again each time one of them opens. */
let data: VillageData | null = null;
let failed = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

export async function reloadVillage(): Promise<void> {
  try {
    const res = await fetch("/api/village", { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    data = (await res.json()) as VillageData;
    failed = false;
  } catch {
    failed = !data;
  }
  tell();
}
/** Shows a change at once, before the server has it. */
export function patchVillage(change: (d: VillageData) => VillageData) {
  if (data) data = change(data);
  tell();
}

export const useVillageData = () => useSyncExternalStore(subscribe, () => data, () => null);
export const useVillageFailed = () => useSyncExternalStore(subscribe, () => failed, () => false);

/** The village as the engine wants it: the houses, plus who is here now and the season. */
export function useVillageWorld(wanted = true): VillageWorld | null {
  const village = useVillageData();
  const { others, shown } = usePresence();
  const { decor } = useDecor();
  useEffect(() => {
    if (wanted) void reloadVillage();
  }, [wanted]);
  return useMemo(() => {
    if (!village) return null;
    const here = new Map((others ?? []).map((h) => [h.id, h.place.label]));
    const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    return {
      me: village.me,
      season: seasonOf(decor?.id ?? null, day),
      homes: village.homes,
      trophies: village.trophies,
      people: village.people.map(({ id, name, look }) => ({ id, name, look, online: here.has(id) || (id === village.me && shown), doing: here.get(id) ?? null })),
    };
  }, [village, others, decor, shown]);
}

type Engine = typeof import("../engine/village");
let engine: Promise<Engine> | null = null;

/** How often this screen shows a picture when there is nothing to draw, in ms: measured while the engine is on its way. */
const screenRhythm = () =>
  new Promise<number>((resolve) => {
    const gaps: number[] = [];
    let last = 0;
    const end = () => resolve(gaps.sort((a, b) => a - b)[gaps.length >> 1] ?? 16);
    const step = (t: number) => {
      if (last) gaps.push(t - last);
      last = t;
      if (gaps.length < 10) requestAnimationFrame(step);
      else end();
    };
    requestAnimationFrame(step);
    setTimeout(end, 700); // a page in the background shows nothing
  });

/** three.js and the village, fetched only when there is something to show. Rejected where 3D doesn't exist. */
export const loadEngine = () =>
  (engine ??= Promise.all([import("../engine/village"), screenRhythm()]).then(([village, ms]) => {
    village.setRhythm(ms);
    return village;
  }));
