"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useDecor } from "@/core/decor/DecorProvider";
import { usePresence } from "@/core/presence/store";
import { toast } from "@/core/ui/components/Toaster";
import { saveHouseAction } from "../actions";
import type { House } from "../domain/house";
import { seasonOf } from "../domain/season";
import { cornerOf } from "../domain/whereabouts";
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
  await saveHouseNow();
  if (!waiting) await ask();
}
async function ask() {
  try {
    const res = await fetch("/api/village", { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    const fresh = (await res.json()) as VillageData;
    // Something was moved at home meanwhile: what is on screen is newer.
    if (!waiting || !data) data = fresh;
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

/** What the village is made of right now, for what can't wait for the page to draw again. */
export const villageNow = () => data;

// ───────── My house, saved by itself a moment after each gesture ─────────

/** The home whose house isn't saved yet. */
let waiting: string | null = null;
let saving: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let trouble = false;
const setHome = (id: string, set: { house?: House; rev?: number }) => patchVillage((d) => ({ ...d, homes: d.homes.map((h) => (h.id === id ? { ...h, ...set } : h)) }));

export function changeHouse(homeId: string, house: House) {
  setHome(homeId, { house });
  waiting = homeId;
  clearTimeout(timer);
  timer = setTimeout(saveHouseNow, 700);
}
/** Resolves once all is saved, or has failed: then it is tried again by itself. */
export function saveHouseNow(): Promise<void> {
  clearTimeout(timer);
  if (!waiting && !saving) return Promise.resolve();
  return (saving ??= send().finally(() => {
    saving = null;
    tell();
  }));
}
async function send() {
  while (waiting) {
    const id = waiting;
    waiting = null;
    const home = data?.homes.find((h) => h.id === id);
    if (!home) return;
    let answer: Awaited<ReturnType<typeof saveHouseAction>>;
    try {
      answer = await saveHouseAction(id, home.house, home.rev);
    } catch {
      waiting = id;
      trouble = true;
      timer = setTimeout(saveHouseNow, 5000);
      return;
    }
    trouble = false;
    if (typeof answer === "number") setHome(id, { rev: answer });
    else {
      waiting = null;
      clearTimeout(timer);
      toast(answer === "stale" ? "La maison a changé entre-temps chez toi : voici sa dernière version." : "Ce changement n'a pas pu être gardé : voici ta maison telle qu'elle était.");
      await ask();
    }
  }
}
/** The last gestures couldn't be saved yet. */
export const useSaveTrouble = () => useSyncExternalStore(subscribe, () => trouble, () => false);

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
    const here = new Map((others ?? []).map((h) => [h.id, h.place]));
    const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    return {
      me: village.me,
      season: seasonOf(decor?.id ?? null, day),
      homes: village.homes,
      trophies: village.trophies,
      notes: village.notes,
      words: village.words,
      unread: village.unread,
      found: village.souvenirs.map((s) => s.k),
      snowman: village.snowman,
      birthdays: village.birthdays,
      founders: village.founders,
      thirsty: village.thirsty,
      chest: village.chests.length > 0,
      people: village.people.map(({ id, name, look, came }) => ({ id, name, look, came, online: here.has(id) || (id === village.me && shown), doing: here.get(id)?.label ?? null, corner: cornerOf(here.get(id)) })),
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
