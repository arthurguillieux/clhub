/**
 * « Le menu narratif » (V1.5 §1.1, R-04): the thread the meneur follows through the whole evening, from
 * the texts file's `menu` — texts read in order; for each part, its days (a night, then a day: the
 * same texts every time, filled with that day's variables), three at the start and as many more as
 * needed; the endings, one chosen among three. Pure, so the thread is tested.
 */
import type { MenuEntry } from "./texts";

export interface ThreadItem {
  /** Unique in the thread: « 2:j3:jour:J-05 ». */
  key: string;
  id: string;
  /** The menu entry it belongs to (its index), and its title. */
  entry: number;
  entryTitle: string;
  /** For a part: which (1 or 2), its day, night or day. */
  part: number | null;
  day: number | null;
  slot: "nuit" | "jour" | null;
}

export interface ThreadGroup {
  key: string;
  entry: number;
  title: string;
  /** « Nuit 2 », « Jour 2 » for a part; the entry's title otherwise. */
  label: string;
  part: number | null;
  day: number | null;
  slot: "nuit" | "jour" | null;
  items: ThreadItem[];
  /** The endings: one text to choose among several. */
  choices?: { titre: string; texte: string }[];
}

/**
 * When a text applies, by night and day (the rules of their `quand`, structured here until the texts
 * file carries them, see the V1.5 report): the patient zero the first night, the contagion nights 1
 * to 3 and its end from the 4th, no event the first day of part 1, the dead's moment once someone died.
 */
export function appliesTo(id: string, part: number, slot: "nuit" | "jour", n: number): boolean {
  if (slot === "nuit") {
    if (id === "N-02") return n === 1;
    if (id === "N-05") return n <= 3;
    if (id === "N-06") return n >= 4;
    if (id === "N-09") return n >= 2;
    return true;
  }
  if (id === "J-04" || /^EVT-/.test(id)) return !(part === 1 && n === 1);
  if (id === "P2-J4") return part === 2 && n === 4;
  return true;
}

/** Misplaced in V0.4's menu (« Introduction partie 2 »): its `quand` says part 2, day 4 — read there. */
const MOVED: Record<string, { part: number; day: number }> = { "P2-J4": { part: 2, day: 4 } };

/** The whole thread: `days[entry]` is how many days a part shows (its start, more once added or played). */
export function buildThread(menu: MenuEntry[], days: Record<number, number>): ThreadGroup[] {
  const groups: ThreadGroup[] = [];
  let part = 0;
  menu.forEach((entry, index) => {
    if (entry.journees) {
      part += 1;
      const count = Math.max(1, days[index] ?? entry.journees_au_depart ?? 3);
      for (let n = 1; n <= count; n++) {
        for (const slot of ["nuit", "jour"] as const) {
          const ids = [...entry.journees[slot]];
          // A text moved here from elsewhere in the menu (P2-J4), at the start of its day.
          if (slot === "jour") for (const [id, at] of Object.entries(MOVED)) if (at.part === part && at.day === n) ids.unshift(id);
          const items = ids.filter((id) => appliesTo(id, part, slot, n)).map((id) => ({ key: `${index}:j${n}:${slot}:${id}`, id, entry: index, entryTitle: entry.titre, part, day: n, slot }));
          groups.push({ key: `${index}:j${n}:${slot}`, entry: index, title: entry.titre, label: `${slot === "nuit" ? "Nuit" : "Jour"} ${n}`, part, day: n, slot, items });
        }
      }
      return;
    }
    if (entry.choix) {
      groups.push({ key: `${index}`, entry: index, title: entry.titre, label: entry.titre, part: null, day: null, slot: null, items: [], choices: entry.choix });
      return;
    }
    const ids = (entry.textes ?? []).filter((id) => !MOVED[id]);
    groups.push({ key: `${index}`, entry: index, title: entry.titre, label: entry.titre, part: null, day: null, slot: null, items: ids.map((id) => ({ key: `${index}:${id}`, id, entry: index, entryTitle: entry.titre, part: null, day: null, slot: null })) });
  });
  return groups;
}

/** The thread's texts in reading order (the endings' chosen text is opened apart). */
export const flatThread = (groups: ThreadGroup[]) => groups.flatMap((g) => g.items);

/**
 * Where « Suivant » goes from a text: its `ensuite` when it names a text of the same night, day or
 * entry (« I1-04 (retour au carrefour) »), else the next text of the thread. For the endings,
 * `ensuite` reads « partie 1 : I2-01 ; partie 2 : CG-02 ».
 */
export function nextKey(groups: ThreadGroup[], key: string, ensuite: string | null | undefined, part: number | null): string | null {
  const all = flatThread(groups);
  const at = all.findIndex((x) => x.key === key);
  const here = all[at];
  if (ensuite && here) {
    const byPart = ensuite.match(new RegExp(`partie ${part ?? 1}\\s*:\\s*([A-Z0-9]+-[A-Z0-9]+)`, "i"))?.[1];
    const target = byPart ?? ensuite.match(/^\s*([A-Z0-9]+-[A-Z0-9]+)/)?.[1];
    if (target) {
      const same = all.find((x) => x.id === target && x.entry === here.entry && x.day === here.day && x.slot === here.slot);
      if (same) return same.key;
    }
  }
  return at >= 0 && at < all.length - 1 ? all[at + 1]!.key : null;
}

/** The first text of a menu entry by its id (an ending's text, read after it's chosen). */
export function keyOf(groups: ThreadGroup[], id: string, near?: { part: number | null }): string | null {
  const all = flatThread(groups);
  return (all.find((x) => x.id === id && (near?.part === undefined || x.part === near.part)) ?? all.find((x) => x.id === id))?.key ?? null;
}
