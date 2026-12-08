/**
 * Integration test — needs a live Postgres with migrations applied (DATABASE_URL).
 * Who is in the list, in which colour, what each month holds, and that nothing else of a calendar gets out.
 */
import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/core/db/client";
import { clubEvent, member, user } from "@/core/db/schema";

const event = (lines: string) => `BEGIN:VEVENT\nUID:${randomUUID()}\nSUMMARY:Dentiste\nLOCATION:Rennes\n${lines}\nEND:VEVENT\n`;
const feeds: Record<string, string> = {
  "https://lea.example/": event("DTSTART;TZID=Europe/Paris:20310110T090000\nDTEND;TZID=Europe/Paris:20310110T103000") + event("DTSTART;TZID=Europe/Paris:20310131T220000\nDTEND;TZID=Europe/Paris:20310201T010000"),
  "https://sam.example/": event("DTSTART;VALUE=DATE:20310110\nDTEND;VALUE=DATE:20310111"),
};
vi.mock("@/core/net/urlSafety", () => ({
  safeFetch: async (url: string) => (feeds[url] ? { ok: true, text: feeds[url] } : null),
  readLimited: async (r: { text: string }) => Buffer.from(r.text),
}));
const { agendaMonths } = await import("./months");

const users: string[] = [];
const ids: Record<string, string> = {};
beforeAll(async () => {
  for (const [name, url] of [["Sam", "https://sam.example/"], ["Léa", "https://lea.example/"], ["Noé", "https://muet.example/"], ["Inès", null]] as const) {
    const id = randomUUID();
    users.push(id);
    await db.insert(user).values({ id, email: `agenda-${id}@example.com`, name, emailVerified: true });
    const [m] = await db.insert(member).values({ userId: id, personalCalendarUrl: url }).returning();
    ids[name] = m!.id;
  }
  await db.insert(clubEvent).values([
    { createdById: ids.Sam!, title: "Raclette", eventDate: "2031-01-10", startTime: "19:30", endTime: "23:00" },
    { createdById: ids.Léa!, title: "Galette", eventDate: "2031-01-10" },
  ]);
});
afterAll(async () => {
  await db.delete(clubEvent).where(inArray(clubEvent.createdById, Object.values(ids)));
  await db.delete(member).where(inArray(member.id, Object.values(ids)));
  await db.delete(user).where(inArray(user.id, users));
});

it("gives the hours month by month, the viewer first, and never what they hold", async () => {
  const seen = await agendaMonths(ids.Léa!, false, "2031-01", "2031-02");
  const ours = seen.people.filter((p) => Object.values(ids).includes(p.id));
  expect(ours.map((p) => p.name)).toEqual(["Moi", "Sam"]); // Noé's doesn't answer, Inès has none
  expect(seen.people[0]).toMatchObject({ id: ids.Léa, me: true, color: "#2edc98" });
  expect(seen.months["2031-01"]!.busy[ids.Léa!]).toEqual({ "2031-01-10": [[540, 630]], "2031-01-31": [[1320, 1440]] });
  expect(seen.months["2031-02"]!.busy[ids.Léa!]).toEqual({ "2031-02-01": [[0, 60]] });
  expect(seen.months["2031-01"]!.busy[ids.Sam!]).toEqual({ "2031-01-10": [[0, 1440]] });
  expect(seen.months["2031-01"]!.events.map((e) => [e.title, e.startTime, e.canManage])).toEqual([["Galette", null, true], ["Raclette", "19:30", false]]);
  expect(JSON.stringify(seen)).not.toMatch(/Dentiste|Rennes|example/);
});
