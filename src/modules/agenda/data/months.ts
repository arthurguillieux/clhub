import { addDays, endOfMonth, parse, startOfMonth, type CalendarDate } from "@/core/date";
import { colorOf, monthOf, type MonthData, type Person } from "../domain";
import { listClubEventsInRange } from "./clubEvents";
import { computeSharedAvailability } from "./sharedAvailability";

export interface AgendaMonths {
  /** Those whose calendar is connected and answers, the viewer first. */
  people: Person[];
  uncountedCount: number;
  months: Record<string, MonthData>;
}

/** The agenda from one month to another (both « 2026-12 », both included), as `viewerId` sees it. */
export async function agendaMonths(viewerId: string, isAdmin: boolean, first: string, last: string): Promise<AgendaMonths> {
  const start = parse(`${first}-01`);
  const end = endOfMonth(parse(`${last}-01`));
  const [availability, events] = await Promise.all([computeSharedAvailability(start, end), listClubEventsInRange(start, end)]);

  const months: Record<string, MonthData> = {};
  for (let m: CalendarDate = start; m <= end; m = startOfMonth(addDays(m, 32))) months[monthOf(m)] = { busy: {}, events: [] };

  const connected = availability.members.filter((m) => m.busy !== null);
  const people = [...connected.filter((m) => m.memberId === viewerId), ...connected.filter((m) => m.memberId !== viewerId)];
  for (const { memberId, busy } of people) {
    for (const [day, spans] of busy ?? []) {
      const month = months[monthOf(day)];
      if (month) (month.busy[memberId] ??= {})[day] = spans;
    }
  }
  for (const e of events) {
    months[monthOf(e.eventDate)]?.events.push({
      id: e.id,
      title: e.title,
      day: e.eventDate,
      startTime: e.startTime,
      endTime: e.endTime,
      description: e.description,
      author: e.authorName,
      canManage: isAdmin || e.createdById === viewerId,
    });
  }
  // The first colour is the viewer's own, whether their calendar is connected or not.
  const shift = people[0]?.memberId === viewerId ? 0 : 1;
  return {
    people: people.map((m, i) => {
      const me = m.memberId === viewerId;
      return { id: m.memberId, name: me ? "Moi" : m.memberName, color: colorOf(i + shift), me };
    }),
    uncountedCount: availability.uncountedCount,
    months,
  };
}
