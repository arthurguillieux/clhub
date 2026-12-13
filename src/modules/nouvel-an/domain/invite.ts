/**
 * The words of the invitation: the club's own, until the organizers write theirs. « {prénom} » becomes
 * each guest's first name, « {dates} » the days they are invited for (not the whole party's). Pure.
 */
export interface InviteFacts {
  title: string;
  place: string;
  message: string;
}

export const defaultSubject = (title: string) => `🥂 ${title} : tu es invité·e`;

export const defaultInviteText = (f: Omit<InviteFacts, "title">) =>
  [`C'est {dates}${f.place ? `, ${f.place}` : ""}.`, f.message.trim(), "Dis-nous si tu viens, quels jours, et ce que tu ne manges pas."].filter(Boolean).join("\n\n");

export const forGuest = (text: string, name: string, dates: string) => text.replace(/\{pr[ée]nom\}/gi, name.trim().split(/\s+/)[0] ?? "").replace(/\{dates\}/gi, dates);

/** A written text as the mail shows it: a paragraph between blank lines. */
export const paragraphs = (text: string) => text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
