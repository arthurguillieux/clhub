/**
 * How finely the village is drawn, chosen by how fast this device really draws: 0 the finest, 4 the lightest.
 * One hitch means nothing (a room being furnished, a message arriving): only a pace that stays slow lowers the picture,
 * and a lowered picture is always given another chance.
 */
const WINDOW = 45;
/** Pictures drawn at ease before trying a finer one. */
const EASY = 150;
const RETRY_MS = 20_000,
  RETRY_MOST_MS = 300_000;

export interface Pace {
  level: number;
  /** Really out of breath, and not only below the pace one would like: then only are pictures few and far between. */
  crawls: boolean;
  /** The time between two pictures; returns the level to go to, or null to stay. `rhythm`: the screen's own, in ms. */
  heard(gap: number, t: number, rhythm: number): number | null;
  /** Something heavy is about to happen: nothing is judged for so long. */
  settle(until: number): void;
  /** Somewhere else, nothing says that what was too much still is. */
  elsewhere(): void;
}

/** The usual gap, without the few hitches among them. */
export function usual(gaps: readonly number[]): number {
  const kept = [...gaps].sort((a, b) => a - b).slice(0, Math.ceil(gaps.length * 0.85));
  return kept.reduce((n, g) => n + g, 0) / (kept.length || 1);
}

export function makePace(first = 0): Pace {
  let gaps: number[] = [],
    from = 0,
    easy = 0,
    slow = 0;
  /** Levels that were too much: when they may be tried again, and how long that took the last time. */
  const barred = new Map<number, { until: number; wait: number }>();
  const fresh = () => ((gaps = []), (easy = 0), (slow = 0));
  return {
    level: first,
    crawls: false,
    heard(gap, t, rhythm) {
      if (t < from || gap > 500) return null;
      gaps.push(gap);
      if (gaps.length < WINDOW) return null;
      if (gaps.length > WINDOW) gaps.shift();
      const mean = usual(gaps);
      if (this.level === 4) this.crawls = mean > (this.crawls ? 60 : 95);
      const most = Math.max(this.level === 3 ? 45 : 22, rhythm * 1.35);
      slow = mean > most ? slow + 1 : 0;
      easy = mean < Math.max(18.5, rhythm * 1.12) ? easy + 1 : 0;
      if (slow > WINDOW && this.level < 4) {
        const last = barred.get(this.level);
        const wait = Math.min(RETRY_MOST_MS, last ? last.wait * 2 : RETRY_MS);
        // Two at once for who is far from it, rather than two changes in a row.
        const next = this.level + (mean > Math.max(45, rhythm * 2.2) && this.level === 0 ? 2 : 1);
        for (let l = this.level; l < next; l++) barred.set(l, { until: t + wait, wait });
        fresh();
        return next;
      }
      if (easy > EASY && this.level > 0 && t >= (barred.get(this.level - 1)?.until ?? 0)) {
        fresh();
        return this.level - 1;
      }
      return null;
    },
    settle(until) {
      from = Math.max(from, until);
      fresh();
    },
    elsewhere() {
      this.crawls = false;
      barred.clear();
    },
  };
}
