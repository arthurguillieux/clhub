import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { fetchBusySlots } from "@/core/ical/fetch";
import { DAY_SLOTS, type DaySlot } from "@/core/ical/parse";
import type { CalendarDate } from "@/core/date";

export { DAY_SLOTS, type DaySlot };

interface MemberAvailability {
  memberId: string;
  memberName: string;
  /** The moments each day is taken. `null` = no calendar connected, or its feed couldn't be read — excluded from the count either way. */
  busy: Map<CalendarDate, Set<DaySlot>> | null;
}

export interface SharedAvailability {
  members: MemberAvailability[];
  /** Members whose calendar isn't counted (not connected, or the feed failed to load) — shown so the tally doesn't look more authoritative than it is. */
  uncountedCount: number;
}

/** Fetches every connected member's calendar in parallel — no caching (see docs/03-roadmap.md), correctness over speed for a handful of members. */
export async function computeSharedAvailability(windowStart: CalendarDate, windowEnd: CalendarDate): Promise<SharedAvailability> {
  const rows = await db
    .select({ id: member.id, name: user.name, personalCalendarUrl: member.personalCalendarUrl })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId));

  const members = await Promise.all(
    rows.map(async (row): Promise<MemberAvailability> => ({
      memberId: row.id,
      memberName: row.name,
      busy: row.personalCalendarUrl ? await fetchBusySlots(row.personalCalendarUrl, windowStart, windowEnd) : null,
    })),
  );

  return { members, uncountedCount: members.filter((m) => m.busy === null).length };
}

/** « La journée » (free all day long) or one moment of it. */
export type Moment = "journee" | DaySlot;

export interface MomentSummary {
  busyMemberNames: string[];
  freeCount: number;
}

export interface DaySummary {
  day: CalendarDate;
  countedTotal: number;
  /** The whole day, then each moment. */
  moments: Record<Moment, MomentSummary>;
}

const isBusy = (busy: Map<CalendarDate, Set<DaySlot>>, day: CalendarDate, moment: Moment) => {
  const slots = busy.get(day);
  if (!slots) return false;
  return moment === "journee" ? slots.size > 0 : slots.has(moment);
};

/** Day by day, who is busy and how many are free: over the whole day, and in the morning, afternoon and evening. */
export function summarizeByDay(availability: SharedAvailability, days: CalendarDate[]): DaySummary[] {
  const counted = availability.members.filter((m): m is MemberAvailability & { busy: Map<CalendarDate, Set<DaySlot>> } => m.busy !== null);
  const moments: Moment[] = ["journee", ...DAY_SLOTS];
  return days.map((day) => {
    const summary = {} as Record<Moment, MomentSummary>;
    for (const moment of moments) {
      const busy = counted.filter((m) => isBusy(m.busy, day, moment));
      summary[moment] = { busyMemberNames: busy.map((m) => m.memberName), freeCount: counted.length - busy.length };
    }
    return { day, countedTotal: counted.length, moments: summary };
  });
}
