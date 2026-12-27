import { createHash } from "node:crypto";

/**
 * The head of each villager, as their own page drew it when they last spoke to the whole village: a page elsewhere in the
 * club draws none. In memory only, like what is said (data/chat.ts); the lines carry its address, never the picture.
 */
const PICTURE = /^data:image\/png;base64,([A-Za-z0-9+/]+=*)$/;
const HEAVY = 60_000;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const holder = globalThis as typeof globalThis & { __clhubFaces?: Map<string, { data: Buffer; v: string }> };
const memory = () => (holder.__clhubFaces ??= new Map());

/** It comes from a browser: a small picture, and nothing else. */
export function keepFace(id: string, picture: unknown): void {
  const written = typeof picture === "string" && picture.length <= HEAVY ? PICTURE.exec(picture)?.[1] : null;
  if (!written) return;
  const data = Buffer.from(written, "base64");
  if (!data.subarray(0, PNG.length).equals(PNG)) return;
  const m = memory();
  if (m.size > 200) m.clear();
  m.set(id, { data, v: createHash("sha1").update(data).digest("hex").slice(0, 10) });
}
export const faceOf = (id: string): Buffer | null => memory().get(id)?.data ?? null;
/** Another look, another address: each is kept for good by the browsers. */
export function faceUrl(id: string): string | null {
  const face = memory().get(id);
  return face ? `/api/village/visage/${id}?v=${face.v}` : null;
}
