import { eq } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, user } from "@/core/db/schema";
import { sendMail } from "@/core/mail/send";
import { wantsEmail } from "@/core/notifications/preferences";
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
  return AnnouncementEmail({ heading: a.heading, body: a.body, link: a.path ? `${appUrl()}${a.path}` : null, cta: a.cta, settingsLink: `${appUrl()}/settings?onglet=notifications` });
}

/** The members who'll get it: everyone with an address, but those who turned the announcements off. */
export async function announcementRecipients(): Promise<{ id: string; email: string }[]> {
  const rows = await db.select({ id: member.id, email: user.email, prefs: member.notifPrefs }).from(member).innerJoin(user, eq(user.id, member.userId));
  return rows.filter((r) => r.email && wantsEmail(r.prefs, "annonces")).map((r) => ({ id: r.id, email: r.email }));
}

export async function sendAnnouncementTo(email: string, a: Announcement): Promise<void> {
  await sendMail({ to: email, subject: a.subject, react: render(a), devFallbackMessage: `${email}: ${a.subject}` });
}

/** To every recipient, one after the other (Resend takes two a second), counting what went and what failed. */
export async function sendAnnouncementToAll(a: Announcement): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  for (const r of await announcementRecipients()) {
    try {
      await sendAnnouncementTo(r.email, a);
      sent++;
    } catch (error) {
      failed++;
      console.error("Announcement mail failed", error);
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  return { sent, failed };
}
