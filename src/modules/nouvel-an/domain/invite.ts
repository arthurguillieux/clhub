/**
 * The invitation, line by line: the club's own words, until the organizers write theirs or take a
 * line out. « {prénom} » becomes each guest's first name, « {dates} » the days they are invited for
 * (not the whole party's). Pure.
 */
export interface InviteFacts {
  title: string;
  place: string;
  message: string;
}

/** The lines around the text, in the mail's order. `keep`: the mail is nothing without it. */
export const INVITE_LINES = [
  { id: "kicker", label: "Petite ligne du haut", usual: "LE CLHUB · nouvel an" },
  { id: "title", label: "Grand titre", usual: "{titre} 🥂" },
  { id: "heading", label: "Phrase d'invitation", usual: "{orga} t'invite !" },
  { id: "when", label: "Les dates", usual: "📅 {dates}" },
  { id: "where", label: "Le lieu", usual: "📍 {lieu}" },
  { id: "text", label: "Texte", usual: "" },
  { id: "cta", label: "Bouton", usual: "Je réponds 🎉", keep: true },
  { id: "footer", label: "Petite ligne du bas", usual: "Ce lien est le tien : il ouvre ta page sans mot de passe. Ne le transfère pas." },
] as const;
export type InviteLine = (typeof INVITE_LINES)[number]["id"];
/** What the organizers changed: a line they wrote, or "" for one they took out. (« text »: only taken out; its words are apart.) */
export type InviteLines = Partial<Record<InviteLine, string>>;

export const usualLine = (id: InviteLine) => INVITE_LINES.find((l) => l.id === id)!.usual;

export const defaultSubject = (title: string) => `🥂 ${title} : tu es invité·e`;

export const defaultInviteText = (f: Pick<InviteFacts, "message">) => [f.message.trim(), "Dis-nous quels jours tu es là et ce que tu ne manges pas : ça prend une minute, tout se passe sur ta page."].filter(Boolean).join("\n\n");

export const forGuest = (text: string, name: string, dates: string) => text.replace(/\{pr[ée]nom\}/gi, name.trim().split(/\s+/)[0] ?? "").replace(/\{dates\}/gi, dates);

/** A written text as the mail shows it: a paragraph between blank lines. */
export const paragraphs = (text: string) => text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

/** Only what differs from the club's words is kept, so the rest keeps following the settings. */
export function ownLines(lines: InviteLines): InviteLines {
  const own: InviteLines = {};
  for (const l of INVITE_LINES) {
    const said = lines[l.id]?.trim();
    if (said === undefined || ("keep" in l && !said)) continue;
    if (l.id === "text" ? said === "" : said !== l.usual) own[l.id] = said;
  }
  return own;
}

export interface Invitation {
  subject: string;
  heading: string;
  lines: string[];
  cta: string;
  look: { kicker: string; title: string; when: string; where: string; footer: string };
}

/** The invitation as one guest reads it. A line that names a place there isn't is left out. */
export function invitation(e: InviteFacts & { subject: string; text: string; lines: InviteLines }, to: { name: string; dates: string; organizer: string }): Invitation {
  const fill = (s: string) =>
    forGuest(s, to.name, to.dates)
      .replace(/\{lieu\}/gi, e.place.trim())
      .replace(/\{titre\}/gi, e.title)
      .replace(/\{orga\}/gi, to.organizer);
  const line = (id: InviteLine) => {
    const said = e.lines[id] ?? usualLine(id);
    return !e.place.trim() && /\{lieu\}/i.test(said) ? "" : fill(said).trim();
  };
  return {
    subject: fill(e.subject.trim() || defaultSubject(e.title)),
    heading: line("heading"),
    lines: e.lines.text === "" ? [] : paragraphs(fill(e.text.trim() || defaultInviteText(e))),
    cta: line("cta") || usualLine("cta"),
    look: { kicker: line("kicker"), title: line("title"), when: line("when"), where: line("where"), footer: line("footer") },
  };
}
