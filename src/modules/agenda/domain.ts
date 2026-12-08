import { DAY_SLOTS, isTaken, WHOLE_DAY, type DaySlot, type Span } from "@/core/ical/times";
import type { CalendarDate } from "@/core/date";

/** « L'agenda en commun » as its screen reads it. Nothing here knows the database or the calendars' text. */

export interface Person {
  id: string;
  name: string;
  color: string;
  me: boolean;
}

export interface AgendaEvent {
  id: string;
  title: string;
  day: string;
  startTime: string | null;
  endTime: string | null;
  description: string | null;
  author: string;
  canManage: boolean;
}

/** One month (« 2026-12 »): who is taken when, member by member then day by day, and the club's events. */
export interface MonthData {
  busy: Record<string, Record<string, Span[]>>;
  events: AgendaEvent[];
}

/** « La journée » (free all day long) or one moment of it. */
export type Moment = "journee" | DaySlot;
export const MOMENTS: Moment[] = ["journee", ...DAY_SLOTS];
export const isFree = (spans: Span[] | undefined, moment: Moment) => (moment === "journee" ? !spans?.length : !isTaken(spans, moment));

/** How a member left the agenda. `off`: the calendars unticked, so someone who connects theirs later shows up. */
export interface AgendaPrefs {
  off: string[];
  view: "mois" | "semaine";
  moment: Moment;
}
/** The club's own events, ticked like a person. */
export const CLUB = "club";

export function readPrefs(raw: unknown): AgendaPrefs {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof AgendaPrefs, unknown>>;
  return {
    off: Array.isArray(p.off) ? p.off.filter((id): id is string => typeof id === "string") : [],
    view: p.view === "semaine" ? "semaine" : "mois",
    moment: MOMENTS.find((m) => m === p.moment) ?? "journee",
  };
}

/** Yours is the first; then each one keeps theirs, whoever is ticked. Dark text reads on all of them, on both grounds. */
const COLORS = ["#2edc98", "#38b6f2", "#ffab2e", "#a78bfa", "#ff7d6b", "#c6bd1f", "#3cc9c0", "#9db0cc", "#c98f5a", "#7fcf3a", "#e49bd8"];
export const colorOf = (index: number) => COLORS[index === 0 ? 0 : 1 + ((index - 1) % (COLORS.length - 1))] as string;

/** « 9 h », « 9 h 30 ». */
export function hourLabel(minutes: number): string {
  const m = minutes % 60;
  return `${Math.floor(minutes / 60)} h${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
}
export const spanLabel = ([from, to]: Span) => (from === 0 && to === WHOLE_DAY ? "toute la journée" : to === WHOLE_DAY ? `à partir de ${hourLabel(from)}` : from === 0 ? `jusqu'à ${hourLabel(to)}` : `${hourLabel(from)} – ${hourLabel(to)}`);

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** « 19 h 30 », « 19 h – 23 h », or null for an event of the whole day. */
export function eventHours(event: { startTime: string | null; endTime: string | null }): string | null {
  if (!event.startTime) return null;
  return `${hourLabel(minutesOf(event.startTime))}${event.endTime ? ` – ${hourLabel(minutesOf(event.endTime))}` : ""}`;
}

/** Where a club event stands in its day: an hour when its end isn't said, up to midnight when it ends after. */
export function eventSpan(event: { startTime: string | null; endTime: string | null }): Span | null {
  if (!event.startTime) return null;
  const from = minutesOf(event.startTime);
  const end = event.endTime ? minutesOf(event.endTime) : from + 60;
  return [from, end <= from ? WHOLE_DAY : Math.min(end, WHOLE_DAY)];
}

export interface Block {
  key: string;
  /** Blocks of one lane never overlap: a person, or one event of the club. */
  lane: string;
  span: Span;
}

/** Side by side when they overlap, the whole width otherwise: `left` and `width` are shares of the day's column. */
export function layoutBlocks<T extends Block>(blocks: T[]): (T & { left: number; width: number })[] {
  const order = [...new Set(blocks.map((b) => b.lane))];
  const out: (T & { left: number; width: number })[] = [];
  let group: T[] = [];
  let end = 0;
  const close = () => {
    const lanes = order.filter((lane) => group.some((b) => b.lane === lane));
    for (const b of group) out.push({ ...b, left: lanes.indexOf(b.lane) / lanes.length, width: 1 / lanes.length });
    group = [];
  };
  for (const b of [...blocks].sort((x, y) => x.span[0] - y.span[0])) {
    if (group.length && b.span[0] >= end) close();
    end = group.length ? Math.max(end, b.span[1]) : b.span[1];
    group.push(b);
  }
  close();
  return out;
}

/** The hours worth drawing: 8 to 22, more if something is earlier or later. Midnight at either end (a whole day, a night) doesn't stretch them. */
export function shownHours(spans: Span[]): Span {
  let [from, to] = [8, 22];
  for (const [a, b] of spans) {
    if (a > 0) from = Math.min(from, Math.floor(a / 60));
    else if (b < WHOLE_DAY) from = Math.min(from, Math.max(0, Math.ceil(b / 60) - 1));
    if (b < WHOLE_DAY) to = Math.max(to, Math.ceil(b / 60));
    else if (a > 0) to = Math.max(to, Math.min(24, Math.floor(a / 60) + 1));
  }
  return [from, to];
}

export const monthOf = (day: CalendarDate | string) => day.slice(0, 7);
