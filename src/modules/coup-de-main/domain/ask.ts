/**
 * « Besoin d'un coup de main ? »: the words and the little rules, pure. The data layer, the pages
 * and the notifications share them.
 */
import { formatFrench, type CalendarDate } from "@/core/date";
import { fold } from "@/modules/recos/domain/shelves";

/** One thing per line (a comma or a semicolon also separates), trimmed, no twin, a sensible number. */
export function parseThings(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/[\n;,]/)) {
    const name = raw.replace(/^[\s\-–•*·]+/, "").replace(/\s+/g, " ").trim().slice(0, 80);
    const key = fold(name);
    if (name.length < 2 || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
    if (out.length >= 30) break;
  }
  return out;
}

/** « samedi 12 déc. », or « du 12 au 14 déc. » */
export function whenLabel(startsOn: string, endsOn: string | null): string {
  const a = formatFrench(startsOn as CalendarDate);
  return endsOn && endsOn !== startsOn ? `du ${a} au ${formatFrench(endsOn as CalendarDate)}` : a;
}

/** « 3 personnes · un diable, une remorque et 2 autres »: the second line of the call. */
export function askDetail(people: number | null, things: string[]): string {
  const parts: string[] = [];
  if (people && people > 0) parts.push(`${people} personne${people > 1 ? "s" : ""}`);
  if (things.length) {
    const shown = things.slice(0, 3).map((t) => t.toLowerCase());
    const rest = things.length - shown.length;
    const list = rest > 0 ? `${shown.join(", ")} et ${rest} autre${rest > 1 ? "s" : ""}` : shown.length > 1 ? `${shown.slice(0, -1).join(", ")} et ${shown[shown.length - 1]}` : shown[0]!;
    parts.push(list);
  }
  return parts.join(" · ");
}

/** What the whole club reads: the heading is the same whatever is needed (« a besoin d'un coup de main »). */
export function askText(by: string, title: string, startsOn: string, endsOn: string | null, people: number | null, things: string[]): string {
  const detail = askDetail(people, things);
  return `🤝 ${by} a besoin d'un coup de main : ${title}, ${whenLabel(startsOn, endsOn)}.${detail ? ` ${detail[0]!.toUpperCase()}${detail.slice(1)}.` : ""}`;
}

/** Does one of my objects answer a thing asked for (« perceuse » ← « Perceuse-visseuse »)? */
export function answers(thing: string, objectName: string): boolean {
  const a = fold(thing);
  const b = fold(objectName);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const words = (s: string) => s.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
  const wb = new Set(words(b));
  return words(a).some((w) => wb.has(w));
}

export type OfferHow = "have" | "find" | "hands";
export const isOfferHow = (v: unknown): v is OfferHow => v === "have" || v === "find" || v === "hands";

/** How a pick reads next to a thing: « chez Léa », « Léa s'en occupe ». */
export function pickedLabel(name: string, how: OfferHow, inPretotheque: boolean): string {
  if (how === "have") return inPretotheque ? `chez ${name} — réservé dans la Prêtothèque` : `${name} l'a`;
  return `${name} s'en occupe (par un ami ou un parent)`;
}
