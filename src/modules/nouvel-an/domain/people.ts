/**
 * A list of people pasted from a spreadsheet (or typed, one per line), read as well as it can be:
 * the organizer sees what was understood, and corrects it, before anyone is added. Pure.
 */
import { whatsappNumber } from "./phone";

export interface Person {
  name: string;
  email: string | null;
  /** When the list has a column of numbers. */
  phone?: string;
}

const EMAIL = /[^\s@<>;,"']+@[^\s@<>;,"']+\.[^\s@<>;,"']+/;
/** Compared without accents, capitals or double spaces. */
export const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Cells that are an answer or a tick, not a name. */
const NOT_A_NAME = /^(oui|non|ok|x|vrai|faux|true|false|peut[- ]?etre|present|absent|homme|femme|m|f|mme|mr|vient)$/;
const isFirst = (c: string) => /^prenoms?$/.test(c);
const isName = (c: string) => /^(noms?( de famille)?|nom (et )?prenoms?|prenoms? (et )?noms?|invite(e|s|es)?|participants?|personnes?|qui)$/.test(c);
const isMail = (c: string) => /^(e-?mails?|mails?|courriels?|adresses?( e-?)?( ?mails?)?)$/.test(c);

export function readPeople(text: string, max = 80): Person[] {
  const rows = text.split(/\r?\n/).filter((l) => l.trim());
  const separator = rows.some((l) => l.includes("\t")) ? "\t" : rows.some((l) => l.includes(";")) ? ";" : ",";
  const cells = rows.map((l) => l.split(separator).map((c) => c.trim().replace(/^"(.*)"$/, "$1").trim()));

  // A first row of titles says which column is which.
  const head = (cells[0] ?? []).map(plain);
  const titled = !EMAIL.test(rows[0] ?? "") && head.some((c) => isFirst(c) || isName(c) || isMail(c));
  const first = titled ? head.findIndex(isFirst) : -1;
  const last = titled ? head.findIndex(isName) : -1;

  const people: Person[] = [];
  for (const row of titled ? cells.slice(1) : cells) {
    const email = EMAIL.exec(row.join(" "))?.[0]?.toLowerCase() ?? null;
    const named = first >= 0 || last >= 0;
    const parts = named
      ? [first >= 0 ? row[first] : "", last >= 0 ? row[last] : ""]
      : row
          .map((c) => c.replace(EMAIL, "").replace(/[<>()]/g, "").trim())
          .filter((c) => /\p{L}/u.test(c) && !NOT_A_NAME.test(plain(c)))
          .slice(0, 2);
    const name = (parts.filter(Boolean).join(" ") || (email?.split("@")[0] ?? "").replace(/[._-]+/g, " ")).replace(/\s+/g, " ").trim().slice(0, 60);
    if (!name) continue;
    const phone = row.find((c) => whatsappNumber(c));
    if (people.some((p) => (email ? p.email === email : !p.email && plain(p.name) === plain(name)))) continue;
    people.push({ name, email, ...(phone ? { phone } : {}) });
    if (people.length >= max) break;
  }
  return people;
}
