/**
 * The line kept open between the club and each page in front of someone: what happens is told at once, instead of waiting
 * for the page to ask. In the server's memory; a page whose line is cut opens another, or asks now and then (link.ts).
 */
export type Tell = (event: string, data: unknown) => void;
interface Ear {
  member: string;
  tell: Tell;
  /** May they hear what is said in the village? */
  village: boolean;
}
const holder = globalThis as typeof globalThis & { __clhubEars?: Set<Ear> };
const ears = () => (holder.__clhubEars ??= new Set());
/** Several tabs, a phone and a computer; beyond that, the oldest line is let go. */
const EACH = 6;

/** Opens a line; what is returned closes it. */
export function listen(member: string, tell: Tell, village: boolean): () => void {
  const ear: Ear = { member, tell, village };
  const mine = [...ears()].filter((e) => e.member === member);
  if (mine.length >= EACH) ears().delete(mine[0]!);
  ears().add(ear);
  return () => void ears().delete(ear);
}
export const isLinked = (member: string): boolean => [...ears()].some((e) => e.member === member);

const said = (ear: Ear, event: string, data: unknown) => {
  try {
    ear.tell(event, data);
  } catch {
    ears().delete(ear); // cut
  }
};
export function tellMember(member: string, event: string, data: unknown = null): void {
  for (const ear of [...ears()]) if (ear.member === member) said(ear, event, data);
}
/** The same thing to everyone, or to each what concerns them (undefined: nothing). */
export function tellEach(event: string, data: (member: string) => unknown, village = false): void {
  const known = new Map<string, unknown>();
  for (const ear of [...ears()]) {
    if (village && !ear.village) continue;
    if (!known.has(ear.member)) known.set(ear.member, data(ear.member));
    const mine = known.get(ear.member);
    if (mine !== undefined) said(ear, event, mine);
  }
}
