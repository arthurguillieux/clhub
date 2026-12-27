"use client";

/** My villager's head, next to what I say to all: as this device last saw it, and drawn again by the village when it is there. */
const KEPT = "clhub-mon-visage";
let painter: (() => Promise<string | null>) | null = null;

/** The village can draw me, for as long as it is on the page. */
export function paintsMe(paint: () => Promise<string | null>): () => void {
  painter = paint;
  return () => {
    if (painter === paint) painter = null;
  };
}
export function keptFace(me: string): string | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT) ?? "null") as { me: string; src: string } | null;
    // Several members may share a tablet.
    return kept?.me === me ? kept.src : null;
  } catch {
    return null; // no storage: drawn each time, or my photo, or my initial
  }
}
/** My head as it is now, when it isn't the one that was kept. */
export async function newFace(me: string): Promise<string | null> {
  const src = await painter?.();
  if (!src || src === keptFace(me)) return null;
  try {
    localStorage.setItem(KEPT, JSON.stringify({ me, src }));
  } catch {} // no room: drawn again next time
  return src;
}
