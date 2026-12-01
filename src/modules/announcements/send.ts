import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { sendMail } from "@/core/mail/send";
import { wantsEmail } from "@/core/notifications/preferences";
import { createNotification } from "@/core/notifications";
import { AnnouncementEmail } from "@/core/mail/templates/AnnouncementEmail";

export interface Announcement {
  subject: string;
  heading: string;
  body: string;
  /** A path on the site (« /recos »), or nothing. */
  path: string | null;
  cta: string | null;
}

const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

function render(a: Announcement) {
  return AnnouncementEmail({ heading: a.heading, body: a.body, link: a.path ? `${appUrl()}${a.path}` : null, cta: a.cta, settingsLink: `${appUrl()}/settings/notifications` });
}

/** The members who'll get it: everyone with an address, but those who turned the announcements off. */
export async function announcementRecipients(): Promise<{ id: string; email: string }[]> {
  const rows = await db.select({ id: member.id, email: user.email, prefs: member.notifPrefs }).from(member).innerJoin(user, eq(user.id, member.userId));
  return rows.filter((r) => r.email && wantsEmail(r.prefs, "annonces")).map((r) => ({ id: r.id, email: r.email }));
}

export async function sendAnnouncementTo(email: string, a: Announcement): Promise<void> {
  await sendMail({ to: email, subject: a.subject, react: render(a), devFallbackMessage: `${email}: ${a.subject}` });
}

/** One announcement at a time: a second « Envoyer » while the first is going out does nothing. */
let sending = false;

/**
 * To every recipient, one after the other (Resend takes two a second), in the background: the
 * admin's page answers at once instead of waiting (a long request gets cut by the NAS's proxy).
 * When it's done, the admin gets a notification on the home page with what went and what failed;
 * each failure's reason goes to the log, without the address.
 */
export async function startAnnouncementToAll(a: Announcement, adminMemberId: string): Promise<number | null> {
  if (sending) return null;
  const recipients = await announcementRecipients();
  sending = true;
  void (async () => {
    let sent = 0;
    const reasons: string[] = [];
    try {
      for (const r of recipients) {
        try {
          await sendAnnouncementTo(r.email, a);
          sent++;
        } catch (error) {
          const reason = error instanceof Error ? error.message.replace(/[^\s@]+@[^\s@]+/g, "<adresse>") : "inconnue";
          reasons.push(reason);
          console.error(`[annonce] envoi échoué : ${reason}`);
        }
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    } finally {
      sending = false;
      const failed = reasons.length;
      const why = failed ? ` Raison : ${[...new Set(reasons)].slice(0, 2).join(" ; ")}` : "";
      await createNotification({
        memberId: adminMemberId,
        kind: "announcement.sent",
        payload: { text: `📣 Annonce « ${a.subject} » envoyée à ${sent} membre${sent > 1 ? "s" : ""}${failed ? `, ${failed} échec${failed > 1 ? "s" : ""}.${why}` : "."}` },
      }).catch((error) => console.error("[annonce] notification", error));
    }
  })();
  return recipients.length;
}
