/**
 * What a Bibliothèque shows (display, shelf, rayon, search) lives after the « # » of its address,
 * never in its query (see Shelves.tsx). An address with a query — an old link — is sent there.
 */
export function hashOf(sp: Record<string, string | string[] | undefined>): string {
  const h = new URLSearchParams();
  for (const k of ["affichage", "vue", "rayon", "q"]) {
    const v = sp[k];
    if (typeof v === "string" && v) h.set(k, v.slice(0, 100));
  }
  return h.size ? `#${h}` : "";
}
