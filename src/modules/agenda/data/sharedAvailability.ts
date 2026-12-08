import { asc, eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { fetchBusyTimes } from "@/core/ical/fetch";
import type { Span } from "@/core/ical/times";
import { isFree, MOMENTS, type Moment } from "../domain";
import type { CalendarDate } from "@/core/date";

interface MemberAvailability {
  memberId: string;
  memberName: string;
  /** The hours each day is taken. `null` = no calendar connected, or its feed couldn't be read — excluded from the count either way. */
  busy: Map<CalendarDate, Span[]> | null;
}

export interface SharedAvailability {
  members: MemberAvailability[];
  /** Members whose calendar isn't counted (not connected, or the feed failed to load) — shown so the tally doesn't look more authoritative than it is. */
  uncountedCount: number;
}

/** Fetches every connected member's calendar in parallel (each feed kept, see core/ical/fetch.ts). */
export async function computeSharedAvailability(windowStart: CalendarDate, windowEnd: CalendarDate): Promise<SharedAvailability> {
  const rows = await db
    .select({ id: member.id, name: user.name, personalCalendarUrl: member.personalCalendarUrl })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    // Always in the same order: each one keeps their colour.
    .orderBy(asc(member.memberNumber));

  const members = await Promise.all(
    rows.map(async (row): Promise<MemberAvailability> => ({
      memberId: row.id,
      memberName: row.name,
      busy: row.personalCalendarUrl ? await fetchBusyTimes(row.personalCalendarUrl, windowStart, windowEnd) : null,
    })),
  );

  return { members, uncountedCount: members.filter((m) => m.busy === null).length };
}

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

/** Day by day, who is busy and how many are free: over the whole day, and in the morning, afternoon and evening. */
export function summarizeByDay(availability: SharedAvailability, days: CalendarDate[]): DaySummary[] {
  const counted = availability.members.filter((m): m is MemberAvailability & { busy: Map<CalendarDate, Span[]> } => m.busy !== null);
  return days.map((day) => {
    const summary = {} as Record<Moment, MomentSummary>;
    for (const moment of MOMENTS) {
      const busy = counted.filter((m) => !isFree(m.busy.get(day), moment));
      summary[moment] = { busyMemberNames: busy.map((m) => m.memberName), freeCount: counted.length - busy.length };
    }
    return { day, countedTotal: counted.length, moments: summary };
  });
}
