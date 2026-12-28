import { desc, eq, gt } from "drizzle-orm";
import { db } from "@/core/db/client";
import { changelogEntry, member } from "@/core/db/schema";
import type { CalendarDate } from "@/core/date";

export interface ChangelogDay {
  date: CalendarDate;
  entries: string[];
}

function groupByDay(rows: { entryDate: string; summary: string }[]): ChangelogDay[] {
  const byDate = new Map<string, string[]>();
  for (const row of rows) {
    const list = byDate.get(row.entryDate) ?? [];
    list.push(row.summary);
    byDate.set(row.entryDate, list);
  }
  return [...byDate.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, entries]) => ({ date: date as CalendarDate, entries }));
}

/** Every day with at least one entry, most recent first; only the last `most` entries, if given. */
export async function listChangelogDays(most?: number): Promise<ChangelogDay[]> {
  const all = db
    .select({ entryDate: changelogEntry.entryDate, summary: changelogEntry.summary })
    .from(changelogEntry)
    .orderBy(desc(changelogEntry.entryDate), desc(changelogEntry.createdAt));
  return groupByDay(await (most ? all.limit(most) : all));
}

/** The latest news a member hasn't seen yet (they open « Nouveautés » to see it), or null. */
export async function unseenNews(seenAt: Date | null): Promise<string | null> {
  const [row] = await db
    .select({ summary: changelogEntry.summary })
    .from(changelogEntry)
    .where(seenAt ? gt(changelogEntry.createdAt, seenAt) : undefined)
    .orderBy(desc(changelogEntry.entryDate), desc(changelogEntry.createdAt))
    .limit(1);
  return row?.summary ?? null;
}

export async function markNewsSeen(memberId: string): Promise<void> {
  await db.update(member).set({ newsSeenAt: new Date() }).where(eq(member.id, memberId));
}
