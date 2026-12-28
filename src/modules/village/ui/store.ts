"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useDecor } from "@/core/decor/DecorProvider";
import { usePresence } from "@/core/presence/store";
import { toast } from "@/core/ui/components/Toaster";
import { mergeHouses } from "../domain/edit";
import type { House } from "../domain/house";
import { gateOf, lotOf } from "../domain/lots";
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
    if (!waiting || !data) {
      data = fresh;
      const mine = homeOfMine();
      saved = mine ? { id: mine.id, house: mine.house } : null;
      if (mine) recover(mine);
    }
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

/** The house as the server has it: what I changed since is told from it. */
let saved: { id: string; house: House } | null = null;
const homeOfMine = () => data?.homes.find((h) => h.members.includes(data!.me)) ?? null;
const gateAt = (plot: number | null) => gateOf(lotOf(plot));

/**
 * What isn't saved yet is also written on this device: the page may be closed, or loaded again for a new version of the
 * club, before the server has it. Found again the next time the village opens.
 */
const DRAFT = "clhub-maison";
const DRAFT_DAYS = 7;
interface Draft {
  id: string;
  me: string;
  house: House;
  base: House;
  at: number;
}
function keepDraft(id: string, house: House) {
  try {
    if (saved?.id === id && data) localStorage.setItem(DRAFT, JSON.stringify({ id, me: data.me, house, base: saved.house, at: Date.now() } satisfies Draft));
  } catch {
    // no room, or no storage on this device: only the server has it then
  }
}
function dropDraft() {
  try {
    localStorage.removeItem(DRAFT);
  } catch {}
}
function recover(mine: { id: string; plot: number | null; house: House }) {
  let draft: Draft | null = null;
  try {
    draft = JSON.parse(localStorage.getItem(DRAFT) ?? "null") as Draft | null;
  } catch {}
  if (!draft) return;
  // Someone else's, on a shared computer: it waits for them.
  if (draft.id !== mine.id || draft.me !== data?.me) return;
  dropDraft();
  if (Date.now() - draft.at > DRAFT_DAYS * 86_400_000) return;
  let house: House;
  try {
    house = mergeHouses(draft.base, draft.house, mine.house, gateAt(mine.plot));
  } catch {
    return;
  }
  if (JSON.stringify(house) === JSON.stringify(mine.house)) return;
  changeHouse(mine.id, house);
  toast("Ta déco n'avait pas eu le temps d'être enregistrée : la revoilà.");
}

/** The home whose house isn't saved yet. */
let waiting: string | null = null;
let saving: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let trouble = false;
const setHome = (id: string, set: { house?: House; rev?: number }) => patchVillage((d) => ({ ...d, homes: d.homes.map((h) => (h.id === id ? { ...h, ...set } : h)) }));

export function changeHouse(homeId: string, house: House) {
  setHome(homeId, { house });
  waiting = homeId;
  keepDraft(homeId, house);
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
type Answer = number | "stale" | "refused";
async function sendHouse(home: string, house: House, rev: number): Promise<Answer> {
  const res = await fetch("/api/village/maison", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ home, house, rev }), cache: "no-store" });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { answer: Answer }).answer;
}
async function send() {
  let crossed = 0;
  while (waiting) {
    const id = waiting;
    waiting = null;
    const home = data?.homes.find((h) => h.id === id);
    if (!home) return;
    const sent = home.house;
    let answer: Answer;
    try {
      answer = await sendHouse(id, sent, home.rev);
      if (answer === "stale" && ++crossed < 5) {
        await join(id);
        continue;
      }
    } catch {
      waiting = id;
      trouble = true;
      timer = setTimeout(saveHouseNow, 5000);
      return;
    }
    trouble = false;
    if (typeof answer === "number") {
      saved = { id, house: sent };
      setHome(id, { rev: answer });
      if (!waiting) dropDraft();
    } else {
      waiting = null;
      clearTimeout(timer);
      dropDraft();
      toast(answer === "stale" ? "La maison a changé entre-temps chez toi : voici sa dernière version." : "Ce changement n'a pas pu être gardé : voici ta maison telle qu'elle était.");
      await ask();
    }
  }
}
/** Told when that happened: the pieces are no longer in the same order. */
const crossings = new Set<() => void>();
export function onCrossed(f: () => void) {
  crossings.add(f);
  return () => {
    crossings.delete(f);
  };
}
let told = 0;
/** Someone else of my home changed it meanwhile: what they did and what I did, together. */
async function join(id: string) {
  const res = await fetch("/api/village", { cache: "no-store" });
  if (!res.ok) throw new Error(String(res.status));
  const theirs = ((await res.json()) as VillageData).homes.find((h) => h.id === id);
  const now = data?.homes.find((h) => h.id === id);
  if (!theirs || !now) throw new Error("home");
  const house = saved?.id === id ? mergeHouses(saved.house, now.house, theirs.house, gateAt(theirs.plot)) : now.house;
  saved = { id, house: theirs.house };
  setHome(id, { house, rev: theirs.rev });
  waiting = id;
  keepDraft(id, house);
  crossings.forEach((f) => f());
  if (Date.now() - told > 60_000) toast("Quelqu'un décorait aussi chez toi : vos changements sont réunis.");
  told = Date.now();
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
      builder: village.builder,
      commons: village.commons,
      news: village.news,
      park: village.park,
      play: village.play,
      east: village.east,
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
