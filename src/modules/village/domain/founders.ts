/** The founders' wing of the museum: whose portraits hang there, and the motto each may give theirs. */
export interface Founder {
  id: string;
  motto: string | null;
}
export const MOST_FOUNDERS = 4;
export const MOTTO_MAX = 80;

/** Whatever was kept, made a list: each once, four at most. */
export function readFounders(raw: unknown): Founder[] {
  const out: Founder[] = [];
  for (const f of Array.isArray(raw) ? raw : []) {
    const { id, motto } = (f ?? {}) as Partial<Founder>;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || out.some((o) => o.id === id)) continue;
    out.push({ id, motto: typeof motto === "string" && motto.trim() ? motto.slice(0, MOTTO_MAX) : null });
  }
  return out.slice(0, MOST_FOUNDERS);
}
