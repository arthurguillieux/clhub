/**
 * What members say in the village, over their villager's head: a line at a time, five minutes, then it's gone. In memory
 * only; whoever isn't in the village at that moment never knew.
 */
const LASTS_MS = 5 * 60_000;
export const VOICE_MAX = 80;
const holder = globalThis as typeof globalThis & { __clhubVoices?: Map<string, { text: string; at: number }> };
const all = () => (holder.__clhubVoices ??= new Map());

/** An empty line takes back the last one. */
export function speak(by: string, line: string, now = Date.now()): void {
  const text = line.replace(/\s+/g, " ").trim().slice(0, VOICE_MAX);
  if (text) all().set(by, { text, at: now });
  else all().delete(by);
}
export function voices(now = Date.now()): Record<string, string> {
  for (const [by, v] of all()) if (now - v.at >= LASTS_MS) all().delete(by);
  return Object.fromEntries([...all()].map(([by, v]) => [by, v.text]));
}
