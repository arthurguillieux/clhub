"use client";

import { useSyncExternalStore } from "react";
import { onTold } from "@/core/presence/link";
import { toast } from "@/core/ui/components/Toaster";
import type { ChatLine } from "../data/chat";

/** What has been said to the whole village since this visit began, and what has just been said, for the top of the screen. */
interface Chat {
  /** This member may hear it: the village is open to them. */
  open: boolean;
  lines: ChatLine[];
  /** Going by at the top of the screen. */
  fresh: ChatLine[];
  /** The window with all of it. */
  reading: boolean;
  /** Kept to the village: nothing goes by elsewhere in the club. */
  quiet: boolean;
}
const EMPTY: Chat = { open: false, lines: [], fresh: [], reading: false, quiet: false };
let state = EMPTY;
const listeners = new Set<() => void>();
function set(next: Partial<Chat>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}
const PASSES_MS = 9000;
const AT_ONCE = 3;
const QUIET = "clhub-discussion-au-village";

function passes(line: ChatLine) {
  set({ fresh: [...state.fresh, line].slice(-AT_ONCE) });
  setTimeout(() => state.fresh.some((l) => l.id === line.id) && set({ fresh: state.fresh.filter((l) => l.id !== line.id) }), PASSES_MS);
}
/** Listens to the club for as long as the page is there. */
export function hearChat(): () => void {
  try {
    if (localStorage.getItem(QUIET)) set({ quiet: true });
  } catch {} // no storage: shown everywhere
  let first = true;
  const stops = [
    onTold<{ lines: ChatLine[]; village: boolean }>("hello", ({ lines, village }) => {
      const known = new Set(state.lines.map((l) => l.id));
      const missed = lines.filter((l) => !known.has(l.id));
      if (missed.length || lines.length !== state.lines.length || village !== state.open) set({ lines, open: village, fresh: state.fresh.filter((f) => lines.some((l) => l.id === f.id)) });
      // Said while the line was cut; what I had already seen before loading the page again doesn't come back.
      if (!first) missed.slice(-AT_ONCE).forEach(passes);
      first = false;
    }),
    onTold<ChatLine>("line", (line) => {
      if (state.lines.some((l) => l.id === line.id)) return;
      set({ lines: [...state.lines, line] });
      passes(line);
    }),
    onTold<{ by: string; face: string }>("face", ({ by, face }) => {
      const drawn = (l: ChatLine) => (l.by === by ? { ...l, face } : l);
      set({ lines: state.lines.map(drawn), fresh: state.fresh.map(drawn) });
    }),
    onTold<string>("unsaid", (id) => set({ lines: state.lines.filter((l) => l.id !== id), fresh: state.fresh.filter((l) => l.id !== id) })),
  ];
  return () => stops.forEach((stop) => stop());
}
export const readChat = (reading: boolean) => set({ reading, ...(reading && { fresh: [] }) });
export function keepQuiet(quiet: boolean) {
  set({ quiet });
  try {
    if (quiet) localStorage.setItem(QUIET, "1");
    else localStorage.removeItem(QUIET);
  } catch {}
}
export async function takeBack(id: string) {
  const res = await fetch("/api/village/paroles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unsay: id }) }).catch(() => null);
  if (!res?.ok) return toast("Ta phrase n'a pas pu être supprimée. Réessaie.");
  set({ lines: state.lines.filter((l) => l.id !== id), fresh: state.fresh.filter((l) => l.id !== id) });
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};
export const useChat = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
