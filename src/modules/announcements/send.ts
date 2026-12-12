import { asc, eq, max } from "drizzle-orm";
import { db } from "@/core/db/client";
import { member, notification, user } from "@/core/db/schema";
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
  /** A picture under /uploads/annonces, shown under the title (mail only). */
  image?: string | null;
}

/** How it goes out: by mail, as a notification (home page + phone), or both. */
export type Channel = "mail" | "notif" | "both";

const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

function render(a: Announcement) {
  return AnnouncementEmail({ heading: a.heading, body: a.body, link: a.path ? `${appUrl()}${a.path}` : null, cta: a.cta, settingsLink: `${appUrl()}/settings/notifications`, image: a.image ? `${appUrl()}${a.image}` : null });
}

/** The club's members, for choosing whom to write to. */
export async function listMembersForAnnouncement(): Promise<{ id: string; name: string }[]> {
  return db.select({ id: member.id, name: user.name }).from(member).innerJoin(user, eq(user.id, member.userId)).orderBy(asc(user.name));
}

/**
 * Who it reaches: everyone, or the members chosen. By mail, those who turned « Les annonces du
 * club » off are left out; as a notification, every one of them gets it on the home page (the phone
 * follows each one's own choice).
 */
export async function announcementRecipients(channel: Channel = "mail", memberIds: string[] | null = null): Promise<{ id: string; email: string | null }[]> {
  const rows = await db.select({ id: member.id, email: user.email, prefs: member.notifPrefs }).from(member).innerJoin(user, eq(user.id, member.userId));
  const chosen = memberIds ? rows.filter((r) => memberIds.includes(r.id)) : rows;
  if (channel === "notif") return chosen.map((r) => ({ id: r.id, email: null }));
  return chosen
    .filter((r) => channel === "both" || (r.email && wantsEmail(r.prefs, "annonces")))
    .map((r) => ({ id: r.id, email: r.email && wantsEmail(r.prefs, "annonces") ? r.email : null }));
}

export async function sendAnnouncementTo(email: string, a: Announcement): Promise<void> {
  await sendMail({ to: email, subject: a.subject, react: render(a), devFallbackMessage: `${email}: ${a.subject}` });
}

/** The words of the notification: the title, or the text itself when it goes only as a notification. */
const notificationText = (a: Announcement, channel: Channel) => (channel === "notif" ? a.body : a.heading).replace(/\s+/g, " ").trim().slice(0, 240);

/** One announcement at a time: a second « Envoyer » while the first is going out does nothing. */
let sending = false;

/**
 * To every recipient, one after the other (Resend takes two a second), in the background: the
 * admin's page answers at once instead of waiting (a long request gets cut by the NAS's proxy).
 * When it's done, the admin gets a notification on the home page with what went and what failed;
 * each failure's reason goes to the log, without the address.
 */
export async function startAnnouncement(a: Announcement, adminMemberId: string, channel: Channel, memberIds: string[] | null): Promise<number | null> {
  if (sending) return null;
  const recipients = await announcementRecipients(channel, memberIds);
  sending = true;
  void (async () => {
    let mailed = 0;
    let notified = 0;
    const reasons: string[] = [];
    try {
      for (const r of recipients) {
        if (channel !== "mail") {
          await createNotification({ memberId: r.id, kind: "club.announcement", payload: { text: notificationText(a, channel), path: a.path } })
            .then(() => notified++)
            .catch((error) => console.error("[annonce] notification", error));
        }
        if (channel !== "notif" && r.email) {
          try {
            await sendAnnouncementTo(r.email, a);
            mailed++;
          } catch (error) {
            const reason = error instanceof Error ? error.message.replace(/[^\s@]+@[^\s@]+/g, "<adresse>") : "inconnue";
            reasons.push(reason);
            console.error(`[annonce] envoi échoué : ${reason}`);
          }
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }
    } finally {
      sending = false;
      const failed = reasons.length;
      const parts = [channel !== "notif" ? `${mailed} mail${mailed > 1 ? "s" : ""}` : null, channel !== "mail" ? `${notified} notification${notified > 1 ? "s" : ""}` : null].filter(Boolean).join(" et ");
      const why = failed ? `, ${failed} échec${failed > 1 ? "s" : ""}. Raison : ${[...new Set(reasons)].slice(0, 2).join(" ; ")}` : ".";
      await createNotification({
        memberId: adminMemberId,
        kind: "announcement.sent",
        payload: { text: `📣 Annonce « ${channel === "notif" ? notificationText(a, channel).slice(0, 60) : a.subject} » envoyée : ${parts}${why}` },
      }).catch((error) => console.error("[annonce] notification", error));
    }
  })();
  return recipients.length;
}

/** When the last announcement left (the admin's « it's done » notification is its trace); null if none yet. */
export async function lastAnnouncementAt(): Promise<Date | null> {
  const [row] = await db.select({ at: max(notification.createdAt) }).from(notification).where(eq(notification.kind, "announcement.sent"));
  return row?.at ?? null;
}
